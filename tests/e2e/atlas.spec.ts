import { expect, test, type Page } from '@playwright/test';
import { MAX_DAY_INDEX, dateToDayIndex } from '../../src/lib/time';
import {
  chooseSelectOption,
  closeAtlas,
  currentWindowText,
  dataPayload,
  launchAtlas,
  readMainLog,
  setKeyDockExpanded,
  waitForAtlasReady,
  waitForLog,
} from './atlasApp';

async function seekTimelineToDate(page: Page, date: string): Promise<void> {
  await page.locator('[data-testid="timeline-slider"]').evaluate((element, nextValue) => {
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, String(nextValue));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, dateToDayIndex(date));
}

const SLIDER_THUMB_RADIUS = 7.5;

async function sliderPointAtRatio(page: Page, ratio: number): Promise<{ x: number; y: number }> {
  const box = await page.locator('[data-testid="timeline-slider"]').boundingBox();
  if (!box) throw new Error('Timeline slider has no bounding box');
  const x = box.x + SLIDER_THUMB_RADIUS + ratio * (box.width - SLIDER_THUMB_RADIUS * 2);
  return { x: Math.min(box.x + box.width - 0.5, Math.max(box.x + 0.5, x)), y: box.y + box.height / 2 };
}

async function clickTimelineSliderRatio(page: Page, ratio: number): Promise<void> {
  const point = await sliderPointAtRatio(page, ratio);
  await page.mouse.click(point.x, point.y);
}

async function dragTimelineSliderRatio(page: Page, fromRatio: number, toRatio: number, steps = 10): Promise<void> {
  const from = await sliderPointAtRatio(page, fromRatio);
  const to = await sliderPointAtRatio(page, toRatio);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps });
  await page.mouse.up();
}

async function projectLngLatToPage(page: Page, lon: number, lat: number): Promise<{ x: number; y: number }> {
  return page.evaluate(
    ({ longitude, latitude }) => {
      const stage = document.querySelector('[data-testid="map-stage"]');
      const canvas = document.querySelector('[data-testid="map-canvas"]');
      if (!stage || !canvas) throw new Error('map projection target missing');
      const [centerLon, centerLat] = (stage.getAttribute('data-map-center') ?? '').split(',').map(Number);
      const zoom = Number(stage.getAttribute('data-map-zoom'));
      const rect = canvas.getBoundingClientRect();
      const world = 512 * 2 ** zoom;
      const xOf = (value: number) => (world * (value + 180)) / 360;
      const yOf = (value: number) => {
        const sin = Math.sin((value * Math.PI) / 180);
        return world * (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI));
      };
      return {
        x: rect.left + rect.width / 2 + xOf(longitude) - xOf(centerLon),
        y: rect.top + rect.height / 2 + yOf(latitude) - yOf(centerLat),
      };
    },
    { longitude: lon, latitude: lat },
  );
}

async function clickTerritoryByAnchor(
  page: Page,
  territoryId: string,
  date: string,
): Promise<void> {
  await seekTimelineToDate(page, date);
  await expect.poll(async () => (await readHistoryMapState(page)).snapshotYear).toBe(Number(date.slice(0, 4)));
  await page.waitForTimeout(250);
  const payload = dataPayload();
  const collection = payload['territories.geojson'] as {
    features: Array<{
      properties: { id: string; label_lng: number; label_lat: number; label_candidates?: Array<[number, number]> };
    }>;
  };
  const feature = collection.features.find((candidate) => candidate.properties.id === territoryId);
  if (!feature) throw new Error(`Missing territory ${territoryId}`);
  const anchors: Array<[number, number]> = [
    [feature.properties.label_lng, feature.properties.label_lat],
    ...(feature.properties.label_candidates ?? []),
  ];
  let point: { x: number; y: number } | null = null;
  for (const [lon, lat] of anchors) {
    const candidate = await projectLngLatToPage(page, lon, lat);
    const onCanvas = await page.evaluate(({ x, y }) => {
      const element = document.elementFromPoint(x, y);
      return element?.tagName === 'CANVAS' && Boolean(element.closest('[data-testid="map-canvas"]'));
    }, candidate);
    if (onCanvas) {
      point = candidate;
      break;
    }
  }
  if (!point) throw new Error(`No unobstructed territory click point for ${territoryId}`);
  await page.mouse.click(point.x, point.y);
  await expect(page.locator('[data-testid="territory-note"]')).toBeVisible();
  await page.waitForTimeout(120);
}

async function dragMapCanvas(page: Page, dx: number, dy = 0, fx = 0.65, fy = 0.75): Promise<void> {
  const box = await page.locator('[data-testid="map-canvas"]').boundingBox();
  if (!box) throw new Error('Map canvas has no bounding box');
  const startX = Math.round(box.x + box.width * fx);
  const startY = Math.round(box.y + box.height * fy);
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + dx, startY + dy, { steps: 8 });
  await page.mouse.up();
}

async function readHistoryMapState(page: Page): Promise<{
  snapshotYear: number;
  activeTerritoryIds: string[];
  activeTerritoryCount: number;
  visibleLabelIds: string[];
  visibleLabelNames: string[];
  visibleLabelCountAttribute: number;
  visibleKeyPlaceIds: string[];
  keyPlaceLabels: Record<string, string>;
  labelMarkerOverlaps: string[];
  labelLabelOverlaps: string[];
  territoryLayer: string | null;
  labelLayer: string | null;
  modernLayer: string | null;
}> {
  return page.evaluate(() => {
    const stage = document.querySelector('[data-testid="map-stage"]') as HTMLElement;
    const labels = Array.from(
      document.querySelectorAll('[data-testid^="map-label-"][data-visible="true"]'),
    ) as HTMLElement[];
    const keyMarkers = Array.from(
      document.querySelectorAll('[data-testid^="key-place-"]:not([data-testid^="place-count"])'),
    ) as HTMLElement[];
    const eventMarkers = Array.from(document.querySelectorAll('[data-testid^="event-marker-"]')) as HTMLElement[];
    const markerBoxes: Array<{ id: string; rect: DOMRect }> = [];
    for (const marker of keyMarkers) {
      if (getComputedStyle(marker).visibility === 'hidden') continue;
      const dot = marker.querySelector<HTMLElement>('.key-place-dot');
      if (dot) markerBoxes.push({ id: marker.dataset.testid ?? 'key-place-dot', rect: dot.getBoundingClientRect() });
      const label = marker.querySelector<HTMLElement>('.key-place-label');
      if (label && getComputedStyle(label).visibility !== 'hidden' && label.offsetWidth > 0) {
        markerBoxes.push({ id: `${marker.dataset.testid ?? 'key-place'}-label`, rect: label.getBoundingClientRect() });
      }
    }
    for (const marker of eventMarkers) {
      if (getComputedStyle(marker).visibility === 'hidden') continue;
      markerBoxes.push({ id: marker.dataset.testid ?? marker.className, rect: marker.getBoundingClientRect() });
    }
    const overlaps: string[] = [];
    for (const label of labels) {
      const labelRect = label.getBoundingClientRect();
      for (const marker of markerBoxes) {
        const markerRect = marker.rect;
        if (
          labelRect.left < markerRect.right &&
          labelRect.right > markerRect.left &&
          labelRect.top < markerRect.bottom &&
          labelRect.bottom > markerRect.top
        ) {
          overlaps.push(`${label.dataset.mapLabel!} -> ${marker.id}`);
        }
      }
    }
    const labelLabelOverlaps: string[] = [];
    for (let index = 0; index < labels.length; index += 1) {
      const first = labels[index].getBoundingClientRect();
      for (let other = index + 1; other < labels.length; other += 1) {
        const second = labels[other].getBoundingClientRect();
        if (first.left < second.right && first.right > second.left && first.top < second.bottom && first.bottom > second.top) {
          labelLabelOverlaps.push(`${labels[index].dataset.mapLabel} <> ${labels[other].dataset.mapLabel}`);
        }
      }
    }
    const keyPlaceLabels: Record<string, string> = {};
    for (const marker of keyMarkers) {
      keyPlaceLabels[marker.dataset.placeId ?? ''] =
        marker.querySelector('.key-place-label')?.textContent ?? '';
    }
    return {
      snapshotYear: Number(stage.getAttribute('data-snapshot-year')),
      activeTerritoryIds: (stage.getAttribute('data-active-territory-ids') ?? '').split(',').filter(Boolean),
      activeTerritoryCount: Number(stage.getAttribute('data-active-territory-count') ?? '0'),
      visibleLabelIds: labels.map((element) => element.dataset.mapLabel ?? ''),
      visibleLabelNames: labels.map(
        (element) => element.querySelector('.map-label-en')?.textContent ?? '',
      ),
      visibleLabelCountAttribute: Number(stage.getAttribute('data-visible-map-labels') ?? '0'),
      visibleKeyPlaceIds: keyMarkers.map((element) => element.dataset.placeId ?? ''),
      keyPlaceLabels,
      labelMarkerOverlaps: overlaps,
      labelLabelOverlaps,
      territoryLayer: stage.getAttribute('data-map-layer-territories'),
      labelLayer: stage.getAttribute('data-map-layer-labels'),
      modernLayer: stage.getAttribute('data-map-layer-modern-boundaries'),
    };
  });
}

async function readVisibleCityLabelTexts(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('.key-place-marker')).flatMap((marker) => {
      const label = marker.querySelector<HTMLElement>('.key-place-label');
      if (!label || !label.offsetWidth) return [];
      const style = getComputedStyle(label);
      const rect = label.getBoundingClientRect();
      const visible =
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        style.opacity !== '0' &&
        rect.right > 0 &&
        rect.left < window.innerWidth &&
        rect.bottom > 0 &&
        rect.top < window.innerHeight;
      return visible ? [label.textContent ?? ''] : [];
    }),
  );
}

async function readTimelineState(page: Page) {
  return page.evaluate(() => {
    const text = (selector: string) =>
      document.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    const dock = document.querySelector<HTMLElement>('.timeline-dock');
    return {
      window: text('[data-testid="stream-window"]'),
      anchorLabel: text('[data-testid="current-anchor"]'),
      anchorDate: text('[data-testid="current-anchor-date"]'),
      anchorPosition: Number(dock?.dataset.anchorPosition ?? '0'),
      sliderValue: Number(document.querySelector<HTMLInputElement>('[data-testid="timeline-slider"]')?.value ?? -1),
      yearBadge: text('[data-testid="current-year"]'),
      hint: text('[data-testid="timeline-window-hint"]'),
      speedUnit: text('[data-testid="speed-unit"]'),
      granularity: dock?.dataset.granularity ?? '',
      atEnd: dock?.dataset.atEnd === 'true',
      ended: text('[data-testid="timeline-ended"]'),
      playbackMode: document
        .querySelector('[data-testid="app-root"]')
        ?.getAttribute('data-playback-mode') ?? '',
      phase: document
        .querySelector('[data-testid="app-root"]')
        ?.getAttribute('data-auto-focus-phase') ?? '',
    };
  });
}

test('boots offline with the 1700 window, bundled historical territories, era key places and no network dependency', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    await expect(page).toHaveTitle('英美历史地图');
    await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText(
      '当前窗口：1700-01-01 至 1700-12-31',
    );
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('Death of John Dryden');
    await expect(page.locator('[data-testid^="key-place-"]')).toHaveCount(11);
    await expect(page.locator('[data-testid="key-place-chicago"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="key-place-washington-dc"]')).toHaveCount(0);
    await expect(page.locator('[data-testid^="event-marker-"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="key-place-london"]')).toHaveClass(/is-active/);
    await expect(page.locator('[data-testid="key-place-london"]')).toHaveAttribute('data-window-event-ids', 'john-dryden-death');
    await expect(page.locator('[data-testid="place-count-london"]')).toHaveText('1');
    await expect(page.locator('[data-testid="seed-notice"]')).toHaveCount(0);
    await expect(page.locator('.runtime-badge, .source-badge')).toHaveCount(0);
    await expect(page.locator('[data-testid="map-stage"]')).not.toContainText('含演示数据，来源待核');
    await expect(page.locator('[data-testid="legend-toggle"]')).toHaveAttribute('aria-expanded', 'false');
    await setKeyDockExpanded(page, true);
    await expect(page.locator('[data-testid="legend-toggle"]')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-testid="legend"]')).toContainText('英国 / 英属');
    expect(await page.locator('canvas.maplibregl-canvas').count()).toBe(1);

    const bridgeInfo = await page.evaluate(async () => {
      const bridge = window.historyAtlas;
      const [events, places, keyPlaces, countries, territories] = await Promise.all([
        bridge.readData('events.json'),
        bridge.readData('places.json'),
        bridge.readData('key_places.json'),
        bridge.readData('countries.geojson'),
        bridge.readData('territories.geojson'),
      ]);
      return {
        events: (events as unknown[]).length,
        places: (places as unknown[]).length,
        keyPlaces: (keyPlaces as unknown[]).length,
        countries: (countries as { features: unknown[] }).features.length,
        territories: (territories as { features: unknown[] }).features.length,
        nodeGlobals:
          typeof (window as unknown as { require?: unknown }).require !== 'undefined' ||
          typeof (window as unknown as { process?: unknown }).process !== 'undefined' ||
          typeof (window as unknown as { Buffer?: unknown }).Buffer !== 'undefined',
        openExternal: typeof bridge.openExternal,
      };
    });
    expect(bridgeInfo).toEqual({
    events: 390,
    places: 149,
      keyPlaces: 16,
      countries: 242,
    territories: 134,
      nodeGlobals: false,
      openExternal: 'function',
    });

    const csp = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute('content');
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain('http://');
    expect(csp).not.toContain('https://');

    const resources = await page.evaluate(() => ({
      timing: performance.getEntriesByType('resource').map((entry) => entry.name),
      assetUrls: Array.from(document.querySelectorAll('script[src], link[rel="stylesheet"]')).map((element) => {
        const value = element.getAttribute('src') ?? element.getAttribute('href') ?? '';
        return new URL(value, window.location.href).href;
      }),
    }));
    expect(resources.assetUrls.length).toBeGreaterThan(0);
    for (const url of resources.assetUrls) expect(url).toMatch(/^file:\/\//);
    for (const url of resources.timing) expect(url).toMatch(/^(file:|blob:|data:)/);

    const markerBounds = await page.evaluate(() => {
      const stage = (document.querySelector('[data-testid="map-stage"]') as HTMLElement).getBoundingClientRect();
      return {
        stage: { left: stage.left, top: stage.top, right: stage.right, bottom: stage.bottom },
        markers: Array.from(document.querySelectorAll('[data-testid^="key-place-"]')).map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            id: element.getAttribute('data-testid'),
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          };
        }),
      };
    });
    expect(markerBounds.markers).toHaveLength(11);
    for (const marker of markerBounds.markers) {
      expect(marker.x, `${marker.id} x`).toBeGreaterThan(markerBounds.stage.left);
      expect(marker.x, `${marker.id} x`).toBeLessThan(markerBounds.stage.right);
      expect(marker.y, `${marker.id} y`).toBeGreaterThan(markerBounds.stage.top);
      expect(marker.y, `${marker.id} y`).toBeLessThan(markerBounds.stage.bottom);
    }

    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
    const log = readMainLog(context);
    expect(log).toContain('Atlas data loaded');
    expect(log).toContain('"events":390');
    expect(log).toContain('Offline map ready');
    expect(log).not.toContain('[network-guard]');

    // window.open is denied by the main process and never creates a child window.
    const opened = await page.evaluate(() => window.open('https://example.com/', '_blank'));
    expect(opened).toBeNull();
    await waitForLog(context, /Blocked renderer window\.open request/);
  } finally {
    await closeAtlas(context);
  }
});

test('natural-unit playback: year/month/day speeds, snapping, year arrows and a terminal stop at 2025-12-31', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    await page.locator('[data-testid="event-focus-toggle"]').click();
    await expect(page.locator('[data-testid="event-focus-toggle"]')).toHaveAttribute('aria-pressed', 'false');
    const root = page.locator('[data-testid="app-root"]');
    const play = page.locator('[data-testid="play-toggle"]');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

    let state = await readTimelineState(page);
    expect(state.window).toBe('当前窗口：1700-01-01 至 1700-12-31');
    expect(state.anchorLabel).toBe('1700年');
    expect(state.yearBadge).toBe('1700');
    expect(state.anchorDate).toBe('1700-01-01');
    expect(state.hint).toBe('年粒度 · 自然年视窗');
    expect(state.speedUnit).toBe('年/秒');
    expect(state.granularity).toBe('year');

    await page.keyboard.press('Space');
    await expect(play).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="playback-state"]')).toContainText('播放中');
    await expect.poll(() => currentWindowText(page), { timeout: 4_000 }).toBe('当前窗口：1701-01-01 至 1701-12-31');
    await page.keyboard.press('Space');
    await expect(play).toHaveAttribute('aria-pressed', 'false');
    const frozenWindow = await currentWindowText(page);
    const frozenPosition = (await readTimelineState(page)).anchorPosition;
    await page.waitForTimeout(450);
    expect(await currentWindowText(page)).toBe(frozenWindow);
    expect((await readTimelineState(page)).anchorPosition).toBe(frozenPosition);

    await page.locator('[data-testid="preset-1630"]').click();
    state = await readTimelineState(page);
    expect(state.window).toBe('当前窗口：1630-01-01 至 1630-12-31');
    expect(state.anchorLabel).toBe('1630年');
    expect(state.yearBadge).toBe('1630');
    expect(state.anchorDate).toBe('1630-01-01');
    expect(state.hint).toBe('年粒度 · 自然年视窗');
    expect(state.speedUnit).toBe('年/秒');
    expect(await page.locator('[data-testid="preset-1630"]').getAttribute('aria-pressed')).toBe('true');

    // Measure continuous anchor movement for each natural unit and speed.
    // 1600 is a leap year (366 days); January has 31 days; one day is 1 day.
    const unitDays: Record<string, number> = { year: 366, month: 31, day: 1 };
    const measured = new Map<string, number>();
    for (const granularity of ['year', 'month', 'day'] as const) {
      await page.locator(`[data-testid="granularity-${granularity}"]`).click();
      await expect(page.locator(`[data-testid="granularity-${granularity}"]`)).toHaveAttribute('aria-pressed', 'true');
      const units: Record<string, string> = { year: '年/秒', month: '月/秒', day: '日/秒' };
      const hints: Record<string, string> = { year: '年粒度 · 自然年视窗', month: '月粒度 · 自然月视窗', day: '日粒度 · 单日视窗' };
      expect((await readTimelineState(page)).speedUnit).toBe(units[granularity]);
      expect((await readTimelineState(page)).hint).toBe(hints[granularity]);
      for (const speed of [0.25, 1, 4] as const) {
        await page.locator('[data-testid="preset-1600"]').click();
        await page.locator(`[data-testid="speed-${speed}"]`).click();
        state = await readTimelineState(page);
        expect(state.anchorDate).toBe('1600-01-01');
        await page.keyboard.press('Space');
        await expect(play).toHaveAttribute('aria-pressed', 'true');
        const begin = await page.evaluate(() => ({
          position: Number((document.querySelector('.timeline-dock') as HTMLElement).dataset.anchorPosition),
          t: performance.now(),
        }));
        await page.waitForTimeout(480);
        const end = await page.evaluate(() => ({
          position: Number((document.querySelector('.timeline-dock') as HTMLElement).dataset.anchorPosition),
          t: performance.now(),
        }));
        await page.keyboard.press('Space');
        await expect(play).toHaveAttribute('aria-pressed', 'false');
        const elapsedSeconds = (end.t - begin.t) / 1000;
        const unitsPerSecond = (end.position - begin.position) / unitDays[granularity] / elapsedSeconds;
        measured.set(`${granularity}:${speed}`, unitsPerSecond);
        expect(unitsPerSecond, `${granularity} ${speed}x measured ${unitsPerSecond}`).toBeGreaterThan(speed * 0.55);
        expect(unitsPerSecond, `${granularity} ${speed}x measured ${unitsPerSecond}`).toBeLessThan(speed * 1.5 + 0.08);
      }
      expect(measured.get(`${granularity}:4`)!).toBeGreaterThan(measured.get(`${granularity}:1`)! * 2.5);
      expect(measured.get(`${granularity}:0.25`)!).toBeLessThan(measured.get(`${granularity}:1`)! * 0.55);
    }

    await page.locator('[data-testid="speed-1"]').click();
    await page.locator('[data-testid="granularity-year"]').click();
    await page.locator('[data-testid="preset-1776"]').click();
    state = await readTimelineState(page);
    expect(state.window).toBe('当前窗口：1776-01-01 至 1776-12-31');
    expect(state.anchorLabel).toBe('1776年');
    expect(state.hint).toBe('年粒度 · 自然年视窗');
    expect(state.speedUnit).toBe('年/秒');
    await page.locator('[data-testid="granularity-month"]').click();
    state = await readTimelineState(page);
    expect(state.window).toBe('当前窗口：1776-01-01 至 1776-01-31');
    expect(state.anchorLabel).toBe('1776年1月');
    expect(state.yearBadge).toBe('1776年1月');
    expect(state.anchorDate).toBe('1776-01-01');
    expect(state.hint).toBe('月粒度 · 自然月视窗');
    expect(state.speedUnit).toBe('月/秒');
    await page.locator('[data-testid="granularity-day"]').click();
    state = await readTimelineState(page);
    expect(state.window).toBe('当前窗口：1776-01-01 至 1776-01-01');
    expect(state.anchorLabel).toBe('1776年1月1日');
    expect(state.yearBadge).toBe('1776年1月1日');
    expect(state.hint).toBe('日粒度 · 单日视窗');
    expect(state.speedUnit).toBe('日/秒');
    await expect(page.locator('[data-testid="preset-1776"]')).toHaveAttribute('aria-pressed', 'true');

    // Granularity snap: day keeps its date, month snaps to the first, year to Jan 1.
    await page.locator('[data-testid="granularity-day"]').click();
    await seekTimelineToDate(page, '1776-07-04');
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1776-07-04');
    expect((await readTimelineState(page)).window).toBe('当前窗口：1776-07-04 至 1776-07-04');
    await page.locator('[data-testid="granularity-month"]').click();
    state = await readTimelineState(page);
    expect(state.anchorDate).toBe('1776-07-01');
    expect(state.window).toBe('当前窗口：1776-07-01 至 1776-07-31');
    expect(state.anchorLabel).toBe('1776年7月');
    await page.locator('[data-testid="granularity-year"]').click();
    state = await readTimelineState(page);
    expect(state.anchorDate).toBe('1776-01-01');
    expect(state.window).toBe('当前窗口：1776-01-01 至 1776-12-31');
    expect(state.anchorLabel).toBe('1776年');

    // Slider seeks snap to the start of the current natural unit.
    await page.locator('[data-testid="granularity-month"]').click();
    await seekTimelineToDate(page, '1776-07-20');
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1776-07-01');
    expect((await readTimelineState(page)).window).toBe('当前窗口：1776-07-01 至 1776-07-31');
    await page.locator('[data-testid="granularity-year"]').click();
    await seekTimelineToDate(page, '1776-09-15');
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1776-01-01');
    expect((await readTimelineState(page)).window).toBe('当前窗口：1776-01-01 至 1776-12-31');

    await page.locator('body').click({ position: { x: 600, y: 80 } });
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => currentWindowText(page)).toBe('当前窗口：1777-01-01 至 1777-12-31');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => currentWindowText(page)).toBe('当前窗口：1776-01-01 至 1776-12-31');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => currentWindowText(page)).toBe('当前窗口：1775-01-01 至 1775-12-31');
    await expect(play).toHaveAttribute('aria-pressed', 'false');

    // Pointer-only scrubber: clicking the right edge reaches the day-level
    // terminal date without focusing the native range; play never wraps.
    await page.locator('[data-testid="granularity-day"]').click();
    await clickTimelineSliderRatio(page, 1);
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('2025-12-31');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))).not.toBe('timeline-slider');
    state = await readTimelineState(page);
    expect(state.window).toBe('当前窗口：2025-12-31 至 2025-12-31');
    expect(state.yearBadge).toBe('2025年12月31日');
    expect(state.hint).toBe('日粒度 · 单日视窗');
    expect(state.atEnd).toBe(true);
    expect(state.ended).toBe('已到 2025-12-31 · 时间轴结束（不循环）');
    await page.keyboard.press('Space');
    await page.waitForTimeout(350);
    state = await readTimelineState(page);
    expect(state.anchorDate).toBe('2025-12-31');
    expect(state.playbackMode).toBe('userPaused');
    await expect(play).toHaveAttribute('aria-pressed', 'false');
    expect(state.ended).toContain('时间轴结束');

    await clickTimelineSliderRatio(page, 0);
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1600-01-01');
    state = await readTimelineState(page);
    expect(state.yearBadge).toBe('1600年1月1日');
    expect(state.window).toBe('当前窗口：1600-01-01 至 1600-01-01');
    expect(state.atEnd).toBe(false);
    expect(state.ended).toBe('');
    await page.locator('[data-testid="granularity-year"]').click();
    await clickTimelineSliderRatio(page, 1);
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('2025-01-01');
    state = await readTimelineState(page);
    expect(state.yearBadge).toBe('2025');
    expect(state.window).toBe('当前窗口：2025-01-01 至 2025-12-31');
    expect(state.atEnd).toBe(false);
    await page.locator('[data-testid="preset-2025"]').click();
    expect((await readTimelineState(page)).window).toBe('当前窗口：2025-01-01 至 2025-12-31');
    await expect(page.locator('[data-testid="stream-item"]').first()).toBeVisible();
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-handled-event-count', '0');
    await expect(root).toHaveAttribute('data-last-focused-event', '');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('sorts the current stream by importance, opens event details from a row, and centres the map after resizing', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    await page.locator('[data-testid="preset-1776"]').click();
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(5);
    const importances = await page
      .locator('[data-testid="stream-item"]')
      .evaluateAll((elements) => elements.map((element) => Number(element.getAttribute('data-importance'))));
    expect(importances).toEqual([5, 5, 5, 4, 4]);
    expect(await page.locator('[data-testid^="event-marker-"]').count()).toBe(1);
    await expect(page.locator('[data-testid="event-marker-battle-trenton"]')).toBeVisible();
    await expect(page.locator('[data-testid="event-marker-john-dryden-death"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="key-place-philadelphia"]')).toHaveAttribute('data-window-event-count', '2');
    await expect(page.locator('[data-testid="place-count-philadelphia"]')).toHaveText('2');

    await page.locator('[data-testid="stream-item"]').first().click();
    const panel = page.locator('[data-testid="detail-panel"]');
    await expect(panel).toBeVisible();
    await expect(page.locator('[data-testid="event-detail"]')).toBeVisible();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Common Sense is published');
    await expect(page.locator('[data-testid="detail-title-zh"]')).toHaveText('托马斯·潘恩《常识》出版');
    await expect(page.locator('[data-testid="detail-summary"]')).toContainText('托马斯·潘恩');
    await expect(panel).toContainText('1776-01-10');
    await expect(panel).toContainText('费城');
    await expect(panel).toContainText('Philadelphia');
    await expect(panel).toContainText('政治');
    await expect(panel.locator('[role="img"]')).toHaveAttribute('aria-label', '重要度 5 / 5：里程碑');
    await expect(page.locator('[data-testid="source-link"]')).toHaveAttribute(
      'href',
      'https://en.wikipedia.org/wiki/Common_Sense',
    );
    await expect(panel).toContainText('演示数据 · 来源待核');

    const stage = page.locator('[data-testid="map-stage"]');
    await expect.poll(() => stage.getAttribute('data-map-center'), { timeout: 5_000 }).toBe('-75.1652,39.9526');
    await expect(stage).toHaveAttribute('data-map-zoom', '7.000');
    const geometry = await page.evaluate(() => {
      const stageRect = (document.querySelector('[data-testid="map-stage"]') as HTMLElement).getBoundingClientRect();
      const markerRect = (document.querySelector('[data-testid="key-place-philadelphia"]') as HTMLElement).getBoundingClientRect();
      return {
        stage: { x: stageRect.x, y: stageRect.y, width: stageRect.width, height: stageRect.height },
        marker: { x: markerRect.x + markerRect.width / 2, y: markerRect.y + markerRect.height / 2 },
      };
    });
    expect(geometry.stage.width).toBeLessThan(900);
    expect(Math.abs(geometry.marker.x - (geometry.stage.x + geometry.stage.width / 2))).toBeLessThan(4);
    expect(Math.abs(geometry.marker.y - (geometry.stage.y + geometry.stage.height / 2))).toBeLessThan(12);

    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    await expect(stage).toHaveAttribute('data-map-center', '-75.1652,39.9526');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('searches events and places, switches place scope, and opens details from map markers and keyboard search', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const search = page.locator('[data-testid="search-input"]');

    // Search for an event: timeline jumps to its date, pauses, and its detail opens.
    await search.fill('Boston Tea Party');
    await expect(page.locator('[data-testid="search-result-event-boston-tea-party"]')).toBeVisible();
    await page.locator('[data-testid="search-result-event-boston-tea-party"]').click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Boston Tea Party');
    await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText(
      '当前窗口：1773-01-01 至 1773-12-31',
    );
    await expect(page.locator('[data-testid="play-toggle"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-testid="stream-window"]').first()).not.toContainText('1774-');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // Place search: all 94 London events, ascending, current-window filter, and item-to-event navigation.
    await search.fill('London');
    await expect(page.locator('[data-testid="search-result-place-london"]')).toBeVisible();
    await page.locator('[data-testid="search-result-place-london"]').click();
    await expect(page.locator('[data-testid="place-title-en"]')).toHaveText('London');
    await expect(page.locator('[data-testid="place-title-zh"]')).toHaveText('伦敦');
    const allItems = page.locator('[data-testid="place-event-item"]');
    await expect(allItems).toHaveCount(94);
    const allDates = await allItems.evaluateAll((elements) => elements.map((element) => element.getAttribute('data-date') ?? ''));
    expect(allDates).toEqual([...allDates].sort());
    await page.locator('[data-testid="place-scope-current"]').click();
    // The quarter-day anchor falls inside the natural year 1773, which now
    // includes London's May 10 event instead of a sliding Dec→Dec window.
    await expect(allItems).toHaveCount(1);
    await page.locator('[data-testid="place-scope-all"]').click();
    await expect(allItems).toHaveCount(94);
    await allItems.first().click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('East India Company receives its royal charter');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // Boston in the 1773-12-16 window contains exactly the Tea Party and the Intolerable Acts.
    await search.fill('Boston');
    await expect(page.locator('[data-testid="search-result-place-boston"]')).toBeVisible();
    await page.locator('[data-testid="search-result-place-boston"]').click();
    await expect(page.locator('[data-testid="place-title-en"]')).toHaveText('Boston');
    await expect(allItems).toHaveCount(15);
    await page.locator('[data-testid="place-scope-current"]').click();
    const bostonDates = await allItems.evaluateAll((elements) => elements.map((element) => element.getAttribute('data-date') ?? ''));
    expect(bostonDates).toEqual(['1773-12-16']);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    const stage = page.locator('[data-testid="map-stage"]');
    const resetMap = async () => {
      await page.locator('[data-testid="map-reset-view"]').click();
      await expect
        .poll(async () => Number(await stage.getAttribute('data-map-zoom')), { timeout: 4_000 })
        .toBeLessThan(3);
      await page.waitForTimeout(150);
    };

    // Real DOM marker clicks open the corresponding panels.
    await resetMap();
    await page.locator('[data-testid="key-place-boston"]').click();
    await expect(page.locator('[data-testid="place-title-en"]')).toHaveText('Boston');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    await resetMap();
    await expect(page.locator('[data-testid="event-marker-boston-tea-party"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="key-place-boston"]')).toHaveAttribute('data-window-event-ids', /boston-tea-party/);
    await expect(page.locator('[data-testid="place-count-boston"]')).toHaveText(
      (await page.locator('[data-testid="key-place-boston"]').getAttribute('data-window-event-count')) ?? '',
    );
    await page.locator('[data-testid="key-place-boston"]').click();
    await expect(page.locator('[data-testid="place-title-en"]')).toHaveText('Boston');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // `/` focuses search; ArrowDown moves from the Boston place row to its first event, Enter opens it.
    await page.keyboard.press('/');
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('data-testid'))).toBe('search-input');
    await search.fill('Boston');
    await expect(page.locator('[data-testid="search-result-place-boston"]')).toBeVisible();
    await search.press('ArrowDown');
    await search.press('Enter');
    await expect(page.locator('[data-testid="detail-panel"]')).toBeVisible();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Boston Tea Party');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // Chinese title search jumps to 1776 and enters through the keyboard.
    await page.keyboard.press('/');
    await search.fill('常识');
    await expect(page.locator('[data-testid="search-result-event-common-sense"]')).toBeVisible();
    await search.press('Enter');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Common Sense is published');
    await expect(page.locator('[data-testid="current-year"]')).toHaveText('1776');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // No-result state and Escape cleanup.
    await search.fill('zzzz-no-such-title');
    await expect(page.locator('.search-empty')).toContainText('没有找到匹配的地点或事件标题');
    await page.keyboard.press('Escape');
    await expect(page.locator('.search-popover')).toHaveCount(0);

    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('shows About and legend controls, keeps Escape precedence, and opens a Wikipedia source through the main-process bridge', async () => {
  const context = await launchAtlas();
  const { page, electronApp } = context;
  try {
    await page.locator('[data-testid="about-button"]').click();
    const dialog = page.locator('[data-testid="about-dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('关于与来源');
    await expect(dialog).toContainText('390');
    await expect(dialog).toContainText('149');
    await expect(dialog).toContainText('Natural Earth');
    await expect(dialog).toContainText('当前为演示 / 学习数据');
    await expect(dialog).toContainText(context.userDataDir);
    await expect(dialog).toContainText('logs\\main.log');
    await expect(dialog).toContainText('Space');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="about-dialog"]')).toHaveCount(0);

    // Legend lives in the left panel, collapses/expands, and still contains all legend facts when open.
    const legendToggle = page.locator('[data-testid="legend-toggle"]');
    await expect(legendToggle).toHaveAttribute('aria-expanded', 'false');
    await legendToggle.click();
    await expect(legendToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-testid="legend"]')).toContainText('当前窗口有事件');
    await expect(page.locator('.legend-body')).toHaveCount(1);
    await legendToggle.click();
    await expect(legendToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.legend-body')).toHaveCount(0);
    await legendToggle.click();
    await expect(page.locator('[data-testid="legend"]')).toContainText('斜线：未细分/属地兜底示意');
    await legendToggle.click();
    await expect(legendToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.legend-body')).toHaveCount(0);

    await page.locator('[data-testid="preset-1776"]').click();
    await page.locator('[data-testid="stream-item"]').first().click();
    await expect(page.locator('[data-testid="event-detail"]')).toBeVisible();
    await page.locator('[data-testid="about-button"]').click();
    await expect(page.locator('[data-testid="about-dialog"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="about-dialog"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="detail-panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // Stub the OS browser call in the main process; the renderer bridge must still perform the IPC flow.
    await electronApp.evaluate(({ shell }) => {
      const protectedGlobal = globalThis as unknown as {
        __atlasOriginalOpenExternal?: typeof shell.openExternal;
        __atlasOpenedUrls?: string[];
      };
      protectedGlobal.__atlasOriginalOpenExternal = shell.openExternal;
      protectedGlobal.__atlasOpenedUrls = [];
      shell.openExternal = async (url: string) => {
        protectedGlobal.__atlasOpenedUrls?.push(url);
        return true;
      };
    });
    await page.locator('[data-testid="stream-item"]').first().click();
    await expect(page.locator('[data-testid="source-link"]')).toHaveAttribute(
      'href',
      'https://en.wikipedia.org/wiki/Common_Sense',
    );
    await page.locator('[data-testid="source-link"]').click();
    await expect
      .poll(() =>
        electronApp.evaluate(() => {
          const protectedGlobal = globalThis as unknown as { __atlasOpenedUrls?: string[] };
          return protectedGlobal.__atlasOpenedUrls ?? [];
        }),
      )
      .toEqual(['https://en.wikipedia.org/wiki/Common_Sense']);
    await waitForLog(context, /Opened source in the system browser/);
    await electronApp.evaluate(({ shell }) => {
      const protectedGlobal = globalThis as unknown as { __atlasOriginalOpenExternal?: typeof shell.openExternal };
      if (protectedGlobal.__atlasOriginalOpenExternal) shell.openExternal = protectedGlobal.__atlasOriginalOpenExternal;
    });

    expect(context.pageErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('keeps the default London key marker clickable, repairs sparse presets, and filters the event stream', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    // Merged primary marker: London alone represents its 1700 event and exposes the place list.
    const marker = page.locator('[data-testid="key-place-london"]');
    await expect(marker).toBeVisible();
    await expect(marker).toHaveAttribute('data-window-event-ids', 'john-dryden-death');
    await expect(page.locator('[data-testid="place-count-london"]')).toHaveText('1');
    await expect(page.locator('[data-testid="event-marker-john-dryden-death"]')).toHaveCount(0);
    await marker.click({ timeout: 3_000 });
    await expect(page.locator('[data-testid="place-detail"]')).toBeVisible();
    await expect(page.locator('[data-testid="place-title-en"]')).toHaveText('London');
    await expect(page.locator('[data-testid="place-event-item"]')).toHaveCount(94);
    await page.locator('[data-testid="place-scope-current"]').click();
    const currentItems = page.locator('[data-testid="place-event-item"]');
    await expect(currentItems).toHaveCount(1);
    await currentItems.first().click();
    await expect(page.locator('[data-testid="event-detail"]')).toBeVisible();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Death of John Dryden');
    await expect(page.locator('[data-testid="detail-title-zh"]')).toHaveText('约翰·德莱顿逝世');
    await expect(page.locator('[data-testid="event-detail"]')).toContainText('1700-05-12');
    await expect(page.locator('[data-testid="event-detail"]')).toContainText('伦敦');
    await expect(page.locator('[data-testid="source-link"]')).toHaveAttribute(
      'href',
      'https://en.wikipedia.org/wiki/John_Dryden',
    );
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // Natural units: a year suggestion preserves the selected day granularity,
    // so it anchors at 1776-01-01 single day; switching granularity to year
    // then exposes the whole natural year without resetting the anchor.
    await page.locator('[data-testid="granularity-day"]').click();
    await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText(
      '当前窗口：1700-01-01 至 1700-01-01',
    );
    await expect(page.locator('[data-testid="stream-empty"]')).toBeVisible();
    await page.locator('[data-testid="preset-1776"]').click();
    await expect(page.locator('[data-testid="granularity-day"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText(
      '当前窗口：1776-01-01 至 1776-01-01',
    );
    await page.locator('[data-testid="granularity-year"]').click();
    await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText(
      '当前窗口：1776-01-01 至 1776-12-31',
    );
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(5);

    // The 1600 preset lands on Jan 1; its natural leap-year window includes Dec 31.
    await page.locator('[data-testid="preset-1600"]').click();
    await expect(page.locator('[data-testid="granularity-year"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText(
      '当前窗口：1600-01-01 至 1600-12-31',
    );
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"]')).toContainText(
      'East India Company receives its royal charter',
    );

    // B-02: filters apply only to the current stream; 1776 has 4 US + 1 UK events.
    await page.locator('[data-testid="preset-1776"]').click();
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(5);
    const country = page.locator('[data-testid="stream-filter-country"]');
    const category = page.locator('[data-testid="stream-filter-category"]');
    const importance = page.locator('[data-testid="stream-filter-importance"]');
    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('The Wealth of Nations');
    await chooseSelectOption(page, 'stream-filter-country', 'US');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(4);
    await chooseSelectOption(page, 'stream-filter-category', 'war');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(2);
    await chooseSelectOption(page, 'stream-filter-importance', '5');
    await expect(page.locator('[data-testid="stream-filter-empty"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(0);
    await page.locator('[data-testid="stream-filter-clear-empty"]').click();
    await expect(country).toHaveAttribute('data-value', 'ALL');
    await expect(category).toHaveAttribute('data-value', 'ALL');
    await expect(importance).toHaveAttribute('data-value', 'ALL');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(5);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('switches regional map views, resolves canonical topics, and opens the Magna Carta background link', async () => {
  const context = await launchAtlas();
  const { page, electronApp } = context;
  try {
    const stage = page.locator('[data-testid="map-stage"]');
    const initialCenter = await stage.getAttribute('data-map-center');
    const initialZoom = Number(await stage.getAttribute('data-map-zoom'));
    expect(initialCenter).toBeTruthy();
    expect(initialZoom).toBeLessThan(3);

    await page.locator('[data-testid="map-view-uk"]').click();
    await expect
      .poll(async () => {
        const [lon, lat] = ((await stage.getAttribute('data-map-center')) ?? '').split(',').map(Number);
        return lon > -15 && lon < 5 && lat > 49 && lat < 61;
      }, { timeout: 5_000 })
      .toBe(true);
    expect(Number(await stage.getAttribute('data-map-zoom'))).toBeGreaterThan(initialZoom);

    await page.locator('[data-testid="map-view-us"]').click();
    await expect
      .poll(async () => {
        const [lon, lat] = ((await stage.getAttribute('data-map-center')) ?? '').split(',').map(Number);
        // The Alaska/Hawaii-aware North America view fits a taller Mercator
        // extent, so its visual centre sits near 52.5°N rather than 45°N.
        return lon > -130 && lon < -60 && lat > 24 && lat < 56;
      }, { timeout: 5_000 })
      .toBe(true);

    await page.locator('[data-testid="map-view-atlantic"]').click();
    await expect.poll(() => stage.getAttribute('data-map-center'), { timeout: 5_000 }).toBe(initialCenter);
    await expect.poll(async () => Number(await stage.getAttribute('data-map-zoom')), { timeout: 5_000 }).toBeCloseTo(
      initialZoom,
      1,
    );

    // B-04: canonical umbrella terms resolve to concrete events through the topic alias layer.
    const search = page.locator('[data-testid="search-input"]');
    await search.fill('光荣革命');
    await expect(page.locator('[data-testid="search-result-event-glorious-revolution"]')).toBeVisible();
    await expect(page.locator('[data-testid="search-result-event-bill-of-rights-1689"]')).toBeVisible();
    await search.fill('美国内战');
    await expect(page.locator('[data-testid="search-result-event-fort-sumter"]')).toBeVisible();
    await expect(page.locator('[data-testid="search-result-event-lee-surrenders"]')).toBeVisible();
    await search.fill('冷战');
    await expect(page.locator('[data-testid="search-result-event-truman-doctrine"]')).toBeVisible();
    await expect(page.locator('[data-testid="search-result-event-soviet-union-dissolved"]')).toBeVisible();
    await search.fill('反恐');
    await expect(page.locator('[data-testid="search-result-event-us-invasion-afghanistan-2001"]')).toBeVisible();
    await search.fill('废除奴隶贸易');
    await expect(page.locator('[data-testid="search-result-event-uk-slave-trade-act-1807"]')).toBeVisible();
    await search.fill('工业革命');
    await expect(page.locator('[data-testid="search-result-event-stockton-darlington-railway-opens"]')).toBeVisible();
    await search.fill('');

    // C-03: the out-of-range Magna Carta background lives in About and opens through the bridge.
    await electronApp.evaluate(({ shell }) => {
      const protectedGlobal = globalThis as unknown as {
        __atlasAuditOriginalOpenExternal?: typeof shell.openExternal;
        __atlasAuditOpenedUrls?: string[];
      };
      protectedGlobal.__atlasAuditOriginalOpenExternal = shell.openExternal;
      protectedGlobal.__atlasAuditOpenedUrls = [];
      shell.openExternal = async (url: string) => {
        protectedGlobal.__atlasAuditOpenedUrls?.push(url);
        return true;
      };
    });
    await page.locator('[data-testid="about-button"]').click();
    const dialog = page.locator('[data-testid="about-dialog"]');
    await expect(dialog).toBeVisible();
    await expect(page.locator('[data-testid="background-reading"]')).toContainText('《大宪章》');
    const backgroundLink = page.locator('[data-testid="background-magna-carta"]');
    await expect(backgroundLink).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Magna_Carta');
    await backgroundLink.click();
    await expect
      .poll(() =>
        electronApp.evaluate(() => {
          const protectedGlobal = globalThis as unknown as { __atlasAuditOpenedUrls?: string[] };
          return protectedGlobal.__atlasAuditOpenedUrls ?? [];
        }),
      )
      .toEqual(['https://en.wikipedia.org/wiki/Magna_Carta']);
    await waitForLog(context, /Opened source in the system browser/);
    await electronApp.evaluate(({ shell }) => {
      const protectedGlobal = globalThis as unknown as {
        __atlasAuditOriginalOpenExternal?: typeof shell.openExternal;
      };
      if (protectedGlobal.__atlasAuditOriginalOpenExternal) {
        shell.openExternal = protectedGlobal.__atlasAuditOriginalOpenExternal;
      }
    });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('presets land on Jan 1 and preserve day granularity; switching to natural year exposes clickable events', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    for (const year of [1600, 1630, 1707, 1776, 1801, 1815, 1861, 1865, 1914, 1939, 1945, 1963, 2001, 2025]) {
      await page.locator('[data-testid="granularity-day"]').click();
      await page.locator(`[data-testid="preset-${year}"]`).click();
      await expect(page.locator('[data-testid="granularity-day"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText(
        `当前窗口：${year}-01-01 至 ${year}-01-01`,
      );
      await page.locator('[data-testid="granularity-year"]').click();
      await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText(
        `当前窗口：${year}-01-01 至 ${year}-12-31`,
      );
      const items = page.locator('[data-testid="stream-item"]');
      await expect.poll(() => items.count(), { timeout: 2_000 }).toBeGreaterThan(0);
      await items.first().click();
      await expect(page.locator('[data-testid="detail-panel"]')).toBeVisible();
      await expect(page.locator('[data-testid="event-detail"]')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    }
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('auto focus locks the camera, flashes twice, dwells, auto-resumes and loops into the next event', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const playToggle = page.locator('[data-testid="play-toggle"]');
    const toggle = page.locator('[data-testid="event-focus-toggle"]');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-handled-event-count', '0');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 3_000 });
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(root).toHaveAttribute('data-last-focused-event', 'john-dryden-death');
    await expect(root).toHaveAttribute('data-handled-event-count', '1');
    await expect(root).toHaveAttribute('data-auto-focus-group-ids', 'john-dryden-death');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Death of John Dryden');
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'true');
    await expect(page.locator('[data-testid="map-zoom-in"]')).toBeDisabled();
    await expect(page.locator('[data-testid="map-view-us"]')).toBeDisabled();

    // A real drag during the flight must not divert or interrupt the camera.
    await dragMapCanvas(page, 120, 20, 0.65, 0.75);

    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flashing', { timeout: 2_000 });
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'true');
    const london = page.locator('[data-testid="key-place-london"]');
    await expect(london).toHaveClass(/is-focus-flash/);
    const flash = await london.locator('.key-place-dot').evaluate((element) => {
      const style = getComputedStyle(element);
      return { name: style.animationName, iterations: style.animationIterationCount, duration: style.animationDuration };
    });
    expect(flash).toEqual({ name: 'event-focus-dot-flash', iterations: '2', duration: '0.35s' });
    await expect(stage).toHaveAttribute('data-last-focus-pan-ms', '1000');
    await expect(stage).toHaveAttribute('data-last-focus-flash-ms', '350');
    await expect(stage).toHaveAttribute('data-last-focus-flash-cycles', '2');
    await expect(stage).toHaveAttribute('data-last-focus-camera-kind', 'fly');
    await expect(stage).toHaveAttribute('data-last-focus-target', 'key-place');
    await expect.poll(() => stage.getAttribute('data-map-center'), { timeout: 3_000 }).toBe('-0.1278,51.5074');
    await expect(stage).toHaveAttribute('data-map-zoom', '7.000');

    // Once flight and both flashes end, dwell starts with the map unlocked.
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'dwelling', { timeout: 2_000 });
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'false');
    await expect(page.locator('[data-testid="map-zoom-in"]')).toBeEnabled();
    await expect(london).not.toHaveClass(/is-focus-flash/, { timeout: 1_000 });

    // Dwell ends with an automatic resume; playback reaches the next event.
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle', { timeout: 2_000 });
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await page.waitForFunction(
      () => {
        const element = document.querySelector('[data-testid="app-root"]');
        return (
          element?.getAttribute('data-last-focused-event') === 'yale-founded' &&
          element?.getAttribute('data-auto-focus-phase') !== 'idle'
        );
      },
      null,
      { timeout: 6_000 },
    );
    await expect(root).toHaveAttribute('data-handled-event-count', '2');
    await expect(root).toHaveAttribute('data-auto-focus-group-ids', 'yale-founded');
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'true');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');

    // Space during the second emphasis now locks the event instead of resuming.
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'false');
    await expect(page.locator('[data-testid="playback-state"]')).toHaveText('已手动暂停 · 当前事件锁定');
    await expect(page.locator('[data-testid="playback-state-hint"]')).toHaveText('再按空格 / 播放继续');
    const lockedWindow = await currentWindowText(page);
    await page.waitForTimeout(2_500);
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    expect(await currentWindowText(page)).toBe(lockedWindow);

    // Disable further auto emphasis while locked, then an explicit Space resumes (focus off).
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(250);
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-handled-event-count', '2');
    await playToggle.click();
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    const pausedWindow = await currentWindowText(page);
    await page.waitForTimeout(400);
    expect(await currentWindowText(page)).toBe(pausedWindow);

    await page.locator('[data-testid="map-reset-view"]').click();
    await expect
      .poll(async () => Number(await stage.getAttribute('data-map-zoom')), { timeout: 4_000 })
      .toBeLessThan(3);
    await page.waitForTimeout(150);
    const centerBeforeDrag = await stage.getAttribute('data-map-center');
    await dragMapCanvas(page, 110, 0, 0.65, 0.75);
    await expect.poll(() => stage.getAttribute('data-map-center'), { timeout: 3_000 }).not.toBe(centerBeforeDrag);
    const zoomBeforeButton = Number(await stage.getAttribute('data-map-zoom'));
    await page.locator('[data-testid="map-zoom-in"]').click();
    await expect
      .poll(async () => Number(await stage.getAttribute('data-map-zoom')), { timeout: 3_000 })
      .toBeGreaterThan(zoomBeforeButton);

    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('manual button/Space during emphasis locks the event; only userPaused resumes', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const playToggle = page.locator('[data-testid="play-toggle"]');
    const playbackState = page.locator('[data-testid="playback-state"]');
    await page.locator('[data-testid="speed-0.25"]').click();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 6_000 });
    await expect(root).toHaveAttribute('data-playback-mode', 'autoFocusPaused');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(playToggle).toHaveAttribute('data-playback-mode', 'autoFocusPaused');
    await expect(playToggle).toHaveAttribute('aria-label', /锁定暂停/);
    await expect(playToggle.locator('.play-icon')).toHaveCount(0);
    await expect(playbackState).toHaveText('事件聚焦暂停中 · 即将继续');
    await expect(page.locator('[data-testid="shortcut-space-hint"]')).toContainText('锁定暂停');
    await expect(root).toHaveAttribute('data-handled-event-count', '1');

    // Clicking the pause button during emphasis cancels the plan and LOCKS the current event.
    await playToggle.click();
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'false');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Death of John Dryden');
    await expect(playbackState).toHaveText('已手动暂停 · 当前事件锁定');
    await expect(page.locator('[data-testid="playback-state-hint"]')).toHaveText('再按空格 / 播放继续');
    await expect(playToggle.locator('.play-icon')).toHaveCount(1);
    const lockedWindow = await currentWindowText(page);
    const lockedPosition = (await readTimelineState(page)).anchorPosition;

    // Wait beyond the 0.25x auto-resume deadline: a stale timer must not resume or advance.
    await page.waitForTimeout(3_300);
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    expect(await currentWindowText(page)).toBe(lockedWindow);
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-handled-event-count', '1');
    await expect(root).toHaveAttribute('data-last-focused-event', 'john-dryden-death');

    // Only an explicit user play resumes. Ordinary pause/resume still alternate normally.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(playbackState).toHaveText('播放中');
    await expect(page.locator('[data-testid="playback-state-hint"]')).toHaveCount(0);
    // At 0.25 natural years/sec the anchor advances inside the same natural
    // year; only the anchor position changes, the window stays 1700 until
    // the clock actually crosses into 1701.
    await expect
      .poll(async () => (await readTimelineState(page)).anchorPosition, { timeout: 2_000 })
      .toBeGreaterThan(lockedPosition + 0.01);
    expect(await currentWindowText(page)).toBe(lockedWindow);
    await playToggle.click();
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    const frozenWindow = await currentWindowText(page);
    await page.waitForTimeout(400);
    expect(await currentWindowText(page)).toBe(frozenWindow);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(250);
    await page.keyboard.press('Space');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('a same-day pair on one key place merges into one primary marker that flashes, badges and auto-resumes', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const playToggle = page.locator('[data-testid="play-toggle"]');
    const eventIds = ['gettysburg-address', 'gettysburg-cemetery-dedicated'];
    await page.locator('[data-testid="granularity-day"]').click();
    await seekTimelineToDate(page, '1863-11-18');
    await expect(page.locator('[data-testid="stream-window"]').first()).toContainText('当前窗口：1863-11-18');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 3_000 });
    await expect(root).toHaveAttribute('data-last-focused-event', 'gettysburg-address');
    expect(await root.getAttribute('data-handled-event-count')).toBe('2');
    expect(((await root.getAttribute('data-auto-focus-group-ids')) ?? '').split(',').sort()).toEqual(eventIds);
    await expect(page.locator('[data-testid="event-marker-gettysburg-address"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="event-marker-gettysburg-cemetery-dedicated"]')).toHaveCount(0);
    await page.waitForFunction(
      () => {
        const element = document.querySelector('[data-testid="app-root"]');
        return (
          element?.getAttribute('data-auto-focus-phase') === 'flashing' &&
          document.querySelector('[data-testid="key-place-gettysburg"]')?.classList.contains('is-focus-flash') &&
          document.querySelector('[data-testid="place-count-gettysburg"]')?.textContent === '2'
        );
      },
      null,
      { timeout: 2_000, polling: 'raf' },
    );
    const animations = await page.evaluate(() => {
      const marker = document.querySelector('[data-testid="key-place-gettysburg"]');
      const dot = marker?.querySelector('.key-place-dot');
      const label = marker?.querySelector('.key-place-label');
      const read = (element: Element | null | undefined) => {
        if (!element) return null;
        const style = getComputedStyle(element);
        return { name: style.animationName, iterations: style.animationIterationCount, duration: style.animationDuration };
      };
      return {
        dot: read(dot),
        label: read(label),
        flashTargets: Array.from(document.querySelectorAll('.is-focus-flash')).map((element) => element.getAttribute('data-testid')),
      };
    });
    expect(animations.dot).toEqual({ name: 'event-focus-dot-flash', iterations: '2', duration: '0.35s' });
    expect(animations.label).toEqual({ name: 'event-focus-label-flash', iterations: '2', duration: '0.35s' });
    expect(animations.flashTargets).toEqual(['key-place-gettysburg']);
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Gettysburg Address');
    await expect(stage).toHaveAttribute('data-last-focus-target', 'group');
    await expect(stage).toHaveAttribute('data-last-focus-camera-kind', 'fly');
    await expect(stage).toHaveAttribute('data-last-focus-event-ids', eventIds.join(','));
    await expect(stage).toHaveAttribute('data-last-focus-target-count', '1');
    await expect(stage).toHaveAttribute('data-last-focus-targets', 'key-place');
    await expect(stage).toHaveAttribute('data-last-focus-pan-ms', '1000');
    await expect(stage).toHaveAttribute('data-last-focus-flash-ms', '350');

    await expect(root).toHaveAttribute('data-auto-focus-phase', 'dwelling', { timeout: 2_000 });
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'false');
    await expect.poll(() => stage.getAttribute('data-map-center'), { timeout: 3_000 }).toBe('-77.2311,39.8309');
    await expect(stage).toHaveAttribute('data-map-zoom', '8.000');
    const viewGeometry = await page.evaluate(() => {
      const bounds = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
      };
      const stageRect = bounds(document.querySelector('[data-testid="map-stage"]') as HTMLElement);
      return {
        stageRect,
        marker: bounds(document.querySelector('[data-testid="key-place-gettysburg"]') as HTMLElement),
      };
    });
    expect(viewGeometry.marker.left).toBeGreaterThanOrEqual(viewGeometry.stageRect.left);
    expect(viewGeometry.marker.right).toBeLessThanOrEqual(viewGeometry.stageRect.right);
    expect(viewGeometry.marker.top).toBeGreaterThanOrEqual(viewGeometry.stageRect.top);
    expect(viewGeometry.marker.bottom).toBeLessThanOrEqual(viewGeometry.stageRect.bottom);

    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle', { timeout: 2_000 });
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('same-day events at different key places use fitBounds and flash only their merged primary markers', async () => {
  const context = await launchAtlas();
  const { page, electronApp } = context;
  try {
    const payload = dataPayload();
    const events = payload['events.json'] as Array<Record<string, unknown>>;
    const moved = events.find((event) => event.id === 'adam-smith-wealth-of-nations');
    if (!moved) throw new Error('Synthetic fixture event not found');
    // Test-only data override: put London's Adam Smith event on the same natural
    // day as Philadelphia's Common Sense so fitBounds has two real coordinates.
    moved.date_start = '1776-01-10';
    moved.date_end = null;
    // Let the freshly launched renderer finish its initial navigation before
    // swapping the IPC handler through the Electron main-process bridge.
    await page.waitForTimeout(500);
    let ipcWired = false;
    for (let attempt = 0; attempt < 6 && !ipcWired; attempt += 1) {
      try {
        await electronApp.evaluate(({ ipcMain }, files) => {
          ipcMain.removeHandler('history-atlas:read-data');
          ipcMain.handle('history-atlas:read-data', (_event, fileName: unknown) => {
            if (typeof fileName !== 'string' || !Object.prototype.hasOwnProperty.call(files, fileName)) {
              throw new Error('Unsupported data file');
            }
            return (files as Record<string, unknown>)[fileName];
          });
        }, payload);
        ipcWired = true;
      } catch (error) {
        if (attempt >= 5) throw error;
        await page.waitForTimeout(500);
      }
    }
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAtlasReady(context);

    const root = page.locator('[data-testid="app-root"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const playToggle = page.locator('[data-testid="play-toggle"]');
    const eventIds = ['adam-smith-wealth-of-nations', 'common-sense'];
    await page.locator('[data-testid="granularity-day"]').click();
    await seekTimelineToDate(page, '1776-01-09');
    await expect(page.locator('[data-testid="stream-window"]').first()).toContainText('当前窗口：1776-01-09');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 3_000 });
    await expect(root).toHaveAttribute('data-last-focused-event', 'adam-smith-wealth-of-nations');
    await expect(root).toHaveAttribute('data-handled-event-count', '2');
    expect(((await root.getAttribute('data-auto-focus-group-ids')) ?? '').split(',').sort()).toEqual([...eventIds].sort());
    await expect(page.locator('[data-testid="event-marker-adam-smith-wealth-of-nations"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="event-marker-common-sense"]')).toHaveCount(0);
    await page.waitForFunction(
      () => {
        const element = document.querySelector('[data-testid="app-root"]');
        return (
          element?.getAttribute('data-auto-focus-phase') === 'flashing' &&
          document.querySelector('[data-testid="key-place-london"]')?.classList.contains('is-focus-flash') &&
          document.querySelector('[data-testid="key-place-philadelphia"]')?.classList.contains('is-focus-flash')
        );
      },
      null,
      { timeout: 2_000, polling: 'raf' },
    );
    const animation = await page.evaluate(() => {
      const read = (target: Element | null | undefined) => {
        if (!target) return null;
        const style = getComputedStyle(target);
        return { name: style.animationName, iterations: style.animationIterationCount, duration: style.animationDuration };
      };
      return {
        london: read(document.querySelector('[data-testid="key-place-london"] .key-place-dot')),
        philadelphia: read(document.querySelector('[data-testid="key-place-philadelphia"] .key-place-dot')),
        flashTargets: Array.from(document.querySelectorAll('.is-focus-flash')).map((element) => element.getAttribute('data-testid')).sort(),
      };
    });
    expect(animation.london).toEqual({ name: 'event-focus-dot-flash', iterations: '2', duration: '0.35s' });
    expect(animation.philadelphia).toEqual({ name: 'event-focus-dot-flash', iterations: '2', duration: '0.35s' });
    expect(animation.flashTargets).toEqual(['key-place-london', 'key-place-philadelphia']);
    await expect(stage).toHaveAttribute('data-last-focus-target', 'group');
    await expect(stage).toHaveAttribute('data-last-focus-camera-kind', 'fit');
    await expect(stage).toHaveAttribute('data-last-focus-target-count', '2');
    await expect(stage).toHaveAttribute('data-last-focus-targets', 'key-place');
    await expect(stage).toHaveAttribute('data-last-focus-event-ids', eventIds.join(','));
    await expect(stage).toHaveAttribute('data-last-focus-pan-ms', '1000');
    await expect(stage).toHaveAttribute('data-last-focus-flash-ms', '350');

    await expect(root).toHaveAttribute('data-auto-focus-phase', 'dwelling', { timeout: 2_000 });
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'false');
    const geometry = await page.evaluate(() => {
      const bounds = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
      };
      const stageRect = bounds(document.querySelector('[data-testid="map-stage"]') as HTMLElement);
      return {
        stageRect,
        markers: ['london', 'philadelphia'].map((placeId) => ({
          id: placeId,
          rect: bounds(document.querySelector(`[data-testid="key-place-${placeId}"]`) as HTMLElement),
        })),
      };
    });
    for (const marker of geometry.markers) {
      expect(marker.rect.left, marker.id).toBeGreaterThanOrEqual(geometry.stageRect.left);
      expect(marker.rect.right, marker.id).toBeLessThanOrEqual(geometry.stageRect.right);
      expect(marker.rect.top, marker.id).toBeGreaterThanOrEqual(geometry.stageRect.top);
      expect(marker.rect.bottom, marker.id).toBeLessThanOrEqual(geometry.stageRect.bottom);
    }
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle', { timeout: 2_000 });
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('turning event focus off during emphasis releases the camera and cancels auto-resume', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const playToggle = page.locator('[data-testid="play-toggle"]');
    const toggle = page.locator('[data-testid="event-focus-toggle"]');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 3_000 });
    await expect(root).toHaveAttribute('data-handled-event-count', '1');
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'true');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'false');
    await expect(page.locator('[data-testid="map-zoom-in"]')).toBeEnabled();
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    const pausedWindow = await currentWindowText(page);
    await page.waitForTimeout(2_600);
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    expect(await currentWindowText(page)).toBe(pausedWindow);
    await expect(root).toHaveAttribute('data-handled-event-count', '1');
    await expect(root).toHaveAttribute('data-last-focused-event', 'john-dryden-death');

    // With the switch still off, the user resumes manually and crosses another
    // event date with no pause, focus, flash or auto-resume.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(async () => Number(await page.locator('[data-testid="timeline-slider"]').inputValue()), { timeout: 4_000 })
      .toBeGreaterThan(dateToDayIndex('1701-10-09'));
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-handled-event-count', '1');
    await expect(page.locator('.is-focus-flash')).toHaveCount(0);
    await playToggle.click();
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('Nottingham event pulses at its true projected coordinates and never parks in the map top-left', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const search = page.locator('[data-testid="search-input"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const marker = page.locator('[data-testid="event-marker-first-english-civil-war"]');
    await search.fill('First English Civil War');
    await page.locator('[data-testid="search-result-event-first-english-civil-war"]').click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('First English Civil War begins');
    await page.waitForFunction(
      () => document.querySelector('[data-testid="event-marker-first-english-civil-war"]')?.classList.contains('is-focus-flash'),
      null,
      { timeout: 2_000, polling: 'raf' },
    );
    const early = await page.evaluate(() => {
      const stageElement = document.querySelector('[data-testid="map-stage"]') as HTMLElement;
      const markerElement = document.querySelector('[data-testid="event-marker-first-english-civil-war"]') as HTMLElement;
      const stageRect = stageElement.getBoundingClientRect();
      const markerRect = markerElement.getBoundingClientRect();
      const centerX = markerRect.left + markerRect.width / 2;
      const centerY = markerRect.top + markerRect.height / 2;
      const pulse = markerElement.querySelector('.event-marker-pulse');
      if (!pulse) throw new Error('Event marker pulse child missing');
      const pulseStyle = getComputedStyle(pulse);
      return {
        pulseAnimation: pulseStyle.animationName,
        pulseIterations: pulseStyle.animationIterationCount,
        pulseDuration: pulseStyle.animationDuration,
        rootAnimation: getComputedStyle(markerElement).animationName,
        distanceFromStageTopLeft: Math.hypot(centerX - stageRect.left, centerY - stageRect.top),
      };
    });
    expect(early.pulseAnimation).toBe('event-focus-marker-flash');
    expect(early.pulseIterations).toBe('2');
    expect(early.pulseDuration).toBe('0.35s');
    expect(early.rootAnimation).toBe('none');
    expect(early.distanceFromStageTopLeft).toBeGreaterThan(100);

    await expect.poll(() => stage.getAttribute('data-map-center'), { timeout: 5_000 }).toBe('-1.1581,52.9548');
    await expect(stage).toHaveAttribute('data-map-zoom', '7.000');
    await expect(marker).not.toHaveClass(/is-focus-flash/, { timeout: 2_000 });
    const landed = await page.evaluate(() => {
      const stageRect = (document.querySelector('[data-testid="map-stage"]') as HTMLElement).getBoundingClientRect();
      const markerRect = (document.querySelector('[data-testid="event-marker-first-english-civil-war"]') as HTMLElement).getBoundingClientRect();
      return {
        dx: Math.abs(markerRect.left + markerRect.width / 2 - (stageRect.left + stageRect.width / 2)),
        dy: Math.abs(markerRect.top + markerRect.height / 2 - (stageRect.top + stageRect.height / 2)),
      };
    });
    expect(landed.dx).toBeLessThan(2.5);
    expect(landed.dy).toBeLessThan(2.5);
    await expect(page.locator('.is-focus-flash')).toHaveCount(0);

    // The standalone non-key marker itself stays clickable at the same true location.
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    await marker.click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('First English Civil War begins');
    await page.waitForFunction(
      () => document.querySelector('[data-testid="event-marker-first-english-civil-war"]')?.classList.contains('is-focus-flash'),
      null,
      { timeout: 2_000, polling: 'raf' },
    );
    const clicked = await page.evaluate(() => {
      const stageRect = (document.querySelector('[data-testid="map-stage"]') as HTMLElement).getBoundingClientRect();
      const markerElement = document.querySelector('[data-testid="event-marker-first-english-civil-war"]') as HTMLElement;
      const markerRect = markerElement.getBoundingClientRect();
      const centerX = markerRect.left + markerRect.width / 2;
      const centerY = markerRect.top + markerRect.height / 2;
      return {
        rootAnimation: getComputedStyle(markerElement).animationName,
        distanceFromStageTopLeft: Math.hypot(centerX - stageRect.left, centerY - stageRect.top),
        pulse: getComputedStyle(markerElement.querySelector('.event-marker-pulse') as Element).animationName,
      };
    });
    expect(clicked.rootAnimation).toBe('none');
    expect(clicked.pulse).toBe('event-focus-marker-flash');
    expect(clicked.distanceFromStageTopLeft).toBeGreaterThan(100);
    await expect(marker).not.toHaveClass(/is-focus-flash/, { timeout: 2_000 });
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('a London key-place event uses one primary marker with its count badge and no adjacent event dot', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const search = page.locator('[data-testid="search-input"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const london = page.locator('[data-testid="key-place-london"]');
    await search.fill('Five Members');
    await page.locator('[data-testid="search-result-event-five-members"]').click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText(
      'Charles I attempts to arrest the Five Members',
    );
    await expect(london).toHaveClass(/is-selected/);
    await page.waitForFunction(
      () => {
        const marker = document.querySelector('[data-testid="key-place-london"]');
        const count = document.querySelector('[data-testid="place-count-london"]');
        return (
          marker?.classList.contains('is-focus-flash') &&
          !document.querySelector('[data-testid="event-marker-five-members"]') &&
          count?.textContent === marker?.getAttribute('data-window-event-count') &&
          (marker?.getAttribute('data-window-event-ids') ?? '').split(',').includes('five-members')
        );
      },
      null,
      { timeout: 2_000, polling: 'raf' },
    );
    const early = await page.evaluate(() => {
      const marker = document.querySelector('[data-testid="key-place-london"]') as HTMLElement;
      const stageRect = (document.querySelector('[data-testid="map-stage"]') as HTMLElement).getBoundingClientRect();
      const markerRect = marker.getBoundingClientRect();
      return {
        flashTargets: Array.from(document.querySelectorAll('.is-focus-flash')).map((element) => element.getAttribute('data-testid')),
        countText: document.querySelector('[data-testid="place-count-london"]')?.textContent,
        countAttribute: marker.getAttribute('data-window-event-count'),
        eventIds: marker.getAttribute('data-window-event-ids'),
        dotAnimation: getComputedStyle(marker.querySelector('.key-place-dot') as Element).animationName,
        dotIterations: getComputedStyle(marker.querySelector('.key-place-dot') as Element).animationIterationCount,
        rootAnimation: getComputedStyle(marker).animationName,
        distanceFromStageTopLeft: Math.hypot(
          markerRect.left + markerRect.width / 2 - stageRect.left,
          markerRect.top + markerRect.height / 2 - stageRect.top,
        ),
      };
    });
    expect(early.flashTargets).toEqual(['key-place-london']);
    expect(early.countText).toBe(early.countAttribute);
    expect(early.eventIds?.split(',')).toContain('five-members');
    expect(early.dotAnimation).toBe('event-focus-dot-flash');
    expect(early.dotIterations).toBe('2');
    expect(early.rootAnimation).toBe('none');
    expect(early.distanceFromStageTopLeft).toBeGreaterThan(100);
    await expect.poll(() => stage.getAttribute('data-map-center'), { timeout: 5_000 }).toBe('-0.1278,51.5074');
    await expect(stage).toHaveAttribute('data-map-zoom', '7.000');
    await expect(london).not.toHaveClass(/is-focus-flash/, { timeout: 2_000 });
    await expect(page.locator('.is-focus-flash')).toHaveCount(0);
    await expect(page.locator('[data-testid="event-marker-five-members"]')).toHaveCount(0);

    const settled = await page.evaluate(() => {
      const stageRect = (document.querySelector('[data-testid="map-stage"]') as HTMLElement).getBoundingClientRect();
      const londonRect = (document.querySelector('[data-testid="key-place-london"]') as HTMLElement).getBoundingClientRect();
      const londonCenter = { x: londonRect.left + londonRect.width / 2, y: londonRect.top + londonRect.height / 2 };
      const eventMarkers = Array.from(document.querySelectorAll('[data-testid^="event-marker-"]')) as HTMLElement[];
      return {
        dx: Math.abs(londonCenter.x - (stageRect.left + stageRect.width / 2)),
        dy: Math.abs(londonCenter.y - (stageRect.top + stageRect.height / 2)),
        samePlaceEventDots: eventMarkers.filter((element) => element.dataset.placeId === 'london').map((element) => element.dataset.testid),
        adjacentEventDots: eventMarkers
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            return Math.hypot(rect.left + rect.width / 2 - londonCenter.x, rect.top + rect.height / 2 - londonCenter.y) <= 28;
          })
          .map((element) => element.dataset.testid),
        keyMarkerCount: document.querySelectorAll('[data-testid="key-place-london"]').length,
        badgeVisible: Boolean(document.querySelector('[data-testid="place-count-london"]')),
      };
    });
    expect(settled.dx).toBeLessThan(2.5);
    expect(settled.dy).toBeLessThan(2.5);
    expect(settled.samePlaceEventDots).toEqual([]);
    expect(settled.adjacentEventDots).toEqual([]);
    expect(settled.keyMarkerCount).toBe(1);
    expect(settled.badgeVisible).toBe(true);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('rapid UK/US event switches leave exactly one current pulse and no stale top-left flash', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const search = page.locator('[data-testid="search-input"]');
    const selections = [
      { id: 'first-english-civil-war', query: 'First English Civil War', target: 'event-marker-first-english-civil-war' },
      { id: 'five-members', query: 'Five Members', target: 'key-place-london' },
      { id: 'battle-long-island', query: 'Battle of Long Island', target: 'key-place-new-york' },
      { id: 'shakespeare-death', query: 'Death of William Shakespeare', target: 'event-marker-shakespeare-death' },
      { id: 'declaration-independence', query: 'Declaration of Independence', target: 'key-place-philadelphia' },
    ];
    for (const selection of selections) {
      await search.fill(selection.query);
      await page.locator(`[data-testid="search-result-event-${selection.id}"]`).click();
      await page.waitForFunction(
        (targetId) => document.querySelector(`[data-testid="${targetId}"]`)?.classList.contains('is-focus-flash'),
        selection.target,
        { timeout: 2_000, polling: 'raf' },
      );
      const state = await page.evaluate((targetId) => {
        const stageRect = (document.querySelector('[data-testid="map-stage"]') as HTMLElement).getBoundingClientRect();
        const flashes = Array.from(document.querySelectorAll('.is-focus-flash')) as HTMLElement[];
        return {
          expectedTarget: targetId,
          flashIds: flashes.map((element) => element.dataset.testid),
          flashes: flashes.map((element) => {
            const rect = element.getBoundingClientRect();
            return {
              distanceFromStageTopLeft: Math.hypot(
                rect.left + rect.width / 2 - stageRect.left,
                rect.top + rect.height / 2 - stageRect.top,
              ),
              rootAnimation: getComputedStyle(element).animationName,
            };
          }),
          selectedEventDots: Array.from(document.querySelectorAll('[data-testid^="event-marker-"]')).filter(
            (element) => element.getAttribute('data-testid') === `event-marker-${targetId}`,
          ).length,
        };
      }, selection.target);
      expect(state.flashIds).toEqual([selection.target]);
      for (const flash of state.flashes) {
        expect(flash.distanceFromStageTopLeft).toBeGreaterThan(80);
        expect(flash.rootAnimation).toBe('none');
      }
      if (selection.target.startsWith('key-place-')) {
        expect(state.selectedEventDots).toBe(0);
        await expect(page.locator(`[data-testid="event-marker-${selection.id}"]`)).toHaveCount(0);
      }
    }
    await page.waitForTimeout(1_100);
    await expect(page.locator('.is-focus-flash')).toHaveCount(0);
    await expect(page.locator('[data-testid="event-marker-first-english-civil-war"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="event-marker-shakespeare-death"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="event-marker-battle-long-island"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="event-marker-declaration-independence"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="key-place-philadelphia"]')).toHaveAttribute('data-window-event-ids', /declaration-independence/);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('Space locks auto-focus pause; only the next explicit Space resumes to the next unhandled event', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const playToggle = page.locator('[data-testid="play-toggle"]');
    const playbackState = page.locator('[data-testid="playback-state"]');
    const playbackHint = page.locator('[data-testid="playback-state-hint"]');
    const shortcut = page.locator('[data-testid="shortcut-space-hint"]');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

    // playing + Space is an immediate manual pause: no later focus may be triggered by the clock.
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await expect(playbackState).toHaveText('播放中');
    await page.waitForTimeout(60);
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(root).toHaveAttribute('data-handled-event-count', '0');
    await expect(root).toHaveAttribute('data-last-focused-event', '');
    await expect(playbackState).toHaveText('已手动暂停 · 当前事件锁定');
    const playingPausedWindow = await currentWindowText(page);
    await page.waitForTimeout(800);
    expect(await currentWindowText(page)).toBe(playingPausedWindow);
    await expect(root).toHaveAttribute('data-handled-event-count', '0');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // Play again and let the 1700 event auto-focus. Space during emphasis locks it.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 4_000 });
    await expect(root).toHaveAttribute('data-playback-mode', 'autoFocusPaused');
    await expect(root).toHaveAttribute('data-last-focused-event', 'john-dryden-death');
    await expect(root).toHaveAttribute('data-handled-event-count', '1');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Death of John Dryden');
    await expect(playbackState).toHaveText('事件聚焦暂停中 · 即将继续');
    await expect(shortcut).toContainText('锁定暂停');
    await expect(playToggle).toHaveAttribute('data-playback-mode', 'autoFocusPaused');
    await expect(playToggle).toHaveAttribute('aria-label', /锁定暂停/);
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(playbackState).toHaveText('已手动暂停 · 当前事件锁定');
    await expect(playbackHint).toHaveText('再按空格 / 播放继续');
    await expect(shortcut).toContainText('播放 / 继续');
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'false');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Death of John Dryden');
    await expect(root).toHaveAttribute('data-last-focused-event', 'john-dryden-death');
    await page.waitForTimeout(160);
    const frozen = await page.evaluate(() => ({
      window: document.querySelector('[data-testid="stream-window"]')?.textContent?.trim(),
      slider: (document.querySelector('[data-testid="timeline-slider"]') as HTMLInputElement).value,
      center: document.querySelector('[data-testid="map-stage"]')?.getAttribute('data-map-center'),
      zoom: document.querySelector('[data-testid="map-stage"]')?.getAttribute('data-map-zoom'),
    }));
    await page.waitForTimeout(2_700);
    expect(
      await page.evaluate(() => ({
        window: document.querySelector('[data-testid="stream-window"]')?.textContent?.trim(),
        slider: (document.querySelector('[data-testid="timeline-slider"]') as HTMLInputElement).value,
        center: document.querySelector('[data-testid="map-stage"]')?.getAttribute('data-map-center'),
        zoom: document.querySelector('[data-testid="map-stage"]')?.getAttribute('data-map-zoom'),
      })),
    ).toEqual(frozen);
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(root).toHaveAttribute('data-handled-event-count', '1');
    await expect(root).toHaveAttribute('data-last-focused-event', 'john-dryden-death');

    // The next Space starts playback again; John is already handled, so the next hit is yale-founded.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(playbackState).toHaveText('播放中');
    await expect(playbackHint).toHaveCount(0);
    await page.waitForFunction(
      () => {
        const element = document.querySelector('[data-testid="app-root"]');
        return (
          element?.getAttribute('data-last-focused-event') === 'yale-founded' &&
          element?.getAttribute('data-auto-focus-phase') !== 'idle'
        );
      },
      null,
      { timeout: 5_000, polling: 'raf' },
    );
    await expect(root).toHaveAttribute('data-playback-mode', 'autoFocusPaused');
    await expect(root).toHaveAttribute('data-handled-event-count', '2');
    await expect(root).toHaveAttribute('data-auto-focus-group-ids', 'yale-founded');
    await expect(playbackState).toHaveText('事件聚焦暂停中 · 即将继续');

    // Two Space keydowns in the same task: autoFocusPaused -> userPaused -> playing.
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      for (let index = 0; index < 2; index += 1) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
      }
    });
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(root).toHaveAttribute('data-handled-event-count', '2');
    await expect(root).toHaveAttribute('data-last-focused-event', 'yale-founded');
    await page.waitForFunction(
      () => {
        const element = document.querySelector('[data-testid="app-root"]');
        return (
          element?.getAttribute('data-last-focused-event') === 'anne-accession' &&
          element?.getAttribute('data-auto-focus-phase') !== 'idle'
        );
      },
      null,
      { timeout: 5_000, polling: 'raf' },
    );
    await expect(root).toHaveAttribute('data-playback-mode', 'autoFocusPaused');
    await expect(root).toHaveAttribute('data-handled-event-count', '3');

    // Three synchronous Space keydowns from auto-pause end in a stable user pause.
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      for (let index = 0; index < 3; index += 1) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
      }
    });
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(root).toHaveAttribute('data-handled-event-count', '3');
    await expect(root).toHaveAttribute('data-last-focused-event', 'anne-accession');
    const lockedAgainWindow = await currentWindowText(page);
    await page.waitForTimeout(1_000);
    expect(await currentWindowText(page)).toBe(lockedAgainWindow);
    await expect(root).toHaveAttribute('data-handled-event-count', '3');

    // Esc closes the panel without changing the paused state; arrow stepping also stays user-paused.
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    const beforeArrow = await currentWindowText(page);
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => currentWindowText(page), { timeout: 2_000 }).not.toBe(beforeArrow);
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(root).toHaveAttribute('data-handled-event-count', '0');
    await page.waitForTimeout(500);
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('1654 renders early Stuart and colonial polities without modern labels or future cities', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    await seekTimelineToDate(page, '1654-07-01');
    await expect
      .poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 3_000 })
      .toBe(1654);
    await expect
      .poll(async () => (await readHistoryMapState(page)).visibleLabelIds.length, { timeout: 3_000 })
      .toBeGreaterThan(10);
    const state = await readHistoryMapState(page);
    expect(state.activeTerritoryIds).toEqual(
      expect.arrayContaining([
        'england-commonwealth',
        'scotland-1600',
        'ireland-1600',
        'new-france',
        'new-netherland',
        'british-colonies-1607',
        'new-spain',
        'spanish-florida-early',
        'indigenous-regions',
      ]),
    );
    expect(state.activeTerritoryIds).not.toEqual(expect.arrayContaining(['great-britain-1707']));
    expect(state.activeTerritoryIds).not.toContain('united-states-1776');
    expect(state.activeTerritoryIds).not.toContain('united-kingdom-1801');
    expect(state.activeTerritoryIds).not.toContain('canada-dominion');
    expect(state.visibleLabelNames).toEqual(
      expect.arrayContaining([
        'ENGLAND',
        'SCOTLAND',
        'IRELAND',
        'NEW FRANCE',
        'NEW NETHERLAND',
        'BRITISH COLONIES',
        'NEW SPAIN',
        'SPANISH FLORIDA',
        'INDIGENOUS PEOPLES',
        'PLYMOUTH',
        'DUBLIN',
      ]),
    );
    for (const forbidden of ['UNITED KINGDOM', 'UNITED STATES', 'CANADA', 'DOMINION OF CANADA', 'BRITISH NORTH AMERICA']) {
      expect(state.visibleLabelNames, forbidden).not.toContain(forbidden);
    }
    expect(state.visibleLabelCountAttribute).toBe(state.visibleLabelIds.length);
    expect(state.labelMarkerOverlaps).toEqual([]);
    expect(state.labelLabelOverlaps).toEqual([]);

    for (const hidden of ['chicago', 'los-angeles', 'san-francisco', 'washington-dc', 'philadelphia', 'gettysburg']) {
      await expect(page.locator(`[data-testid="key-place-${hidden}"]`), hidden).toHaveCount(0);
    }
    for (const shown of ['boston', 'new-york', 'jamestown', 'london', 'edinburgh']) {
      await expect(page.locator(`[data-testid="key-place-${shown}"]`), shown).toBeVisible();
    }
    expect(state.visibleKeyPlaceIds).not.toContain('philadelphia');
    expect(state.keyPlaceLabels['new-york']).toBe('新阿姆斯特丹');
    await expect(page.locator('[data-testid="key-place-new-york"]')).toHaveAttribute('data-historical-name', 'true');
    await expect(page.locator('[data-testid="key-place-new-york"]')).toHaveAttribute('data-display-name-en', 'New Amsterdam');

    const layers = await page.evaluate(() => {
      const label = document.querySelector('[data-testid^="map-label-"][data-visible="true"]') as HTMLElement;
      const key = document.querySelector('[data-testid^="key-place-"]') as HTMLElement;
      return {
        labelZ: Number(getComputedStyle(label).zIndex),
        keyZ: Number(getComputedStyle(key).zIndex),
        labelPointerEvents: getComputedStyle(label).pointerEvents,
      };
    });
    expect(layers.labelZ).toBeLessThan(layers.keyZ);
    expect(layers.labelPointerEvents).toBe('none');
    await setKeyDockExpanded(page, true);
    await expect(page.locator('[data-testid="legend-countries"]')).toContainText('英国 / 英属');
    await expect(page.locator('[data-testid="legend-countries"]')).toContainText('美国 / 英属北美');
    await expect(page.locator('[data-testid="legend-hatch-note"]')).toContainText('斜线：未细分/属地兜底示意');
    await expect(page.locator('[data-testid="legend-territory-note"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="map-layer-territories-state"]')).toHaveText('开');
    await expect(page.locator('[data-testid="map-layer-labels-state"]')).toHaveText('开');
    await expect(page.locator('[data-testid="map-layer-modern-boundaries-state"]')).toHaveText('关');
    await expect(page.locator('[data-testid="map-layer-territories"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="map-layer-labels"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="map-layer-modern-boundaries"]')).toHaveAttribute('aria-pressed', 'false');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('historical territories and labels switch across 1776, 1801, 1861, 1922, 1991 and 2025 snapshots', async () => {
  const context = await launchAtlas();
  const { page } = context;
  const checkpoints: Array<{
    year: number;
    territories: string[];
    labels: string[];
    forbidden: string[];
  }> = [
    {
      year: 1776,
      territories: ['united-states-1776', 'great-britain-1707', 'british-north-america', 'british-florida'],
      labels: ['UNITED STATES', 'GREAT BRITAIN', 'BRITISH NORTH AMERICA', 'BRITISH FLORIDA', 'INDIGENOUS PEOPLES'],
      forbidden: ['NEW FRANCE', 'NEW NETHERLAND', 'UNITED KINGDOM', 'CANADA', 'DOMINION OF CANADA'],
    },
    {
      year: 1801,
      territories: ['united-kingdom-1801', 'united-states-1783', 'british-north-america', 'spanish-florida-late'],
      labels: ['UNITED KINGDOM', 'UNITED STATES', 'BRITISH NORTH AMERICA', 'NEW SPAIN', 'SPANISH FLORIDA', 'INDIGENOUS PEOPLES'],
      forbidden: ['GREAT BRITAIN', 'NEW FRANCE', 'NEW NETHERLAND'],
    },
    {
      year: 1861,
      territories: ['union-states', 'confederate-states', 'british-north-america', 'mexico-1821'],
      labels: ['UNION', 'CONFEDERACY', 'UNITED KINGDOM', 'BRITISH NORTH AMERICA', 'MEXICO'],
      forbidden: ['DOMINION OF CANADA', 'CANADA', 'NEW SPAIN'],
    },
    {
      year: 1922,
      territories: ['united-kingdom-1922', 'irish-free-state', 'canada-dominion', 'united-states-1865'],
      labels: ['UNITED KINGDOM', 'IRISH FREE STATE', 'DOMINION OF CANADA', 'UNITED STATES'],
      forbidden: ['UNION', 'CONFEDERACY', 'GREAT BRITAIN'],
    },
    {
      year: 1991,
      territories: ['united-kingdom-1922', 'ireland-1937', 'canada-1982', 'united-states-1865'],
      labels: ['UNITED KINGDOM', 'IRELAND', 'CANADA', 'UNITED STATES', 'MEXICO'],
      forbidden: ['SOVIET UNION', 'WEST GERMANY', 'EAST GERMANY', 'DOMINION OF CANADA', 'IRISH FREE STATE'],
    },
    {
      year: 2025,
      territories: ['united-kingdom-1922', 'ireland-1937', 'canada-1982', 'united-states-1865'],
      labels: ['UNITED KINGDOM', 'IRELAND', 'CANADA', 'UNITED STATES', 'MEXICO'],
      forbidden: ['SOVIET UNION', 'WEST GERMANY', 'EAST GERMANY', 'DOMINION OF CANADA', 'IRISH FREE STATE'],
    },
  ];
  try {
    for (const checkpoint of checkpoints) {
      await seekTimelineToDate(page, `${checkpoint.year}-07-01`);
      await expect
        .poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 3_000 })
        .toBe(checkpoint.year);
      await expect
        .poll(async () => (await readHistoryMapState(page)).visibleLabelIds.length, { timeout: 3_000 })
        .toBeGreaterThan(5);
      // Wait for the trailing label placement pass to reflect this checkpoint,
      // not just for any >5 labels left over from the previous year.
      await expect
        .poll(
          async () => {
            const visibleNames = (await readHistoryMapState(page)).visibleLabelNames;
            return checkpoint.labels.every((label) => visibleNames.includes(label));
          },
          { timeout: 4_000 },
        )
        .toBe(true);
      const state = await readHistoryMapState(page);
      await expect(page.locator('[data-testid="map-stage"]')).toHaveAttribute('data-active-land-fallback-count', '7');
      expect(state.activeTerritoryIds, `${checkpoint.year} territories`).toEqual(
        expect.arrayContaining(checkpoint.territories),
      );
      expect(state.visibleLabelNames, `${checkpoint.year} labels`).toEqual(
        expect.arrayContaining(checkpoint.labels),
      );
      for (const forbidden of checkpoint.forbidden) {
        expect(state.visibleLabelNames, `${checkpoint.year} forbidden ${forbidden}`).not.toContain(forbidden);
      }
      await expect.poll(async () => (await readHistoryMapState(page)).labelMarkerOverlaps, { timeout: 3_000 }).toEqual([]);
      await expect.poll(async () => (await readHistoryMapState(page)).labelLabelOverlaps, { timeout: 3_000 }).toEqual([]);
    }

    // Polygons never disappear by zoom. The widened Atlantic overview already
    // renders all active European powers; zoom only changes label density.
    await seekTimelineToDate(page, '1654-07-01');
    await expect
      .poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 3_000 })
      .toBe(1654);
    // The trailing collision-placement pass runs on its own animation frame;
    // wait for the 1654 label set instead of reading the previous year's DOM.
    await expect
      .poll(async () => (await readHistoryMapState(page)).visibleLabelNames, { timeout: 4_000 })
      .toEqual(expect.arrayContaining(['FRANCE', 'SPAIN', 'DUTCH REPUBLIC', 'SWEDEN', 'DENMARK–NORWAY', 'HABSBURG MONARCHY']));
    const beforeUk = await readHistoryMapState(page);
    expect(beforeUk.visibleLabelNames).toEqual(
      expect.arrayContaining(['FRANCE', 'SPAIN', 'DUTCH REPUBLIC', 'SWEDEN', 'DENMARK–NORWAY', 'HABSBURG MONARCHY']),
    );
    expect(beforeUk.activeTerritoryIds).toEqual(
      expect.arrayContaining(['france-1600', 'spain-1600', 'dutch-republic', 'sweden-1600', 'ottoman-empire']),
    );
    expect(beforeUk.visibleLabelNames).not.toContain('NORTH SEA');
    await page.locator('[data-testid="map-view-uk"]').click();
    await expect
      .poll(async () => Number(await page.locator('[data-testid="map-stage"]').getAttribute('data-map-zoom')), { timeout: 4_000 })
      .toBeGreaterThan(4);
    await expect
      .poll(async () => (await readHistoryMapState(page)).visibleLabelNames.includes('NORTH SEA'), { timeout: 4_000 })
      .toBe(true);
    const ukState = await readHistoryMapState(page);
    expect(ukState.visibleLabelNames).toEqual(
      expect.arrayContaining(['ENGLAND', 'SCOTLAND', 'IRELAND', 'DUTCH REPUBLIC', 'NORTH SEA', 'PLYMOUTH', 'DUBLIN']),
    );
    expect(ukState.activeTerritoryIds).toEqual(
      expect.arrayContaining(['france-1600', 'spain-1600', 'dutch-republic', 'sweden-1600', 'ottoman-empire']),
    );
    expect(ukState.activeTerritoryIds).toEqual(beforeUk.activeTerritoryIds);
    expect(ukState.activeTerritoryCount).toBe(beforeUk.activeTerritoryCount);
    expect(ukState.labelMarkerOverlaps).toEqual([]);
    const ukLayerOrder = await page.evaluate(() => {
      const label = document.querySelector('[data-testid^="map-label-"][data-visible="true"]') as HTMLElement;
      const key = document.querySelector('[data-testid^="key-place-"]') as HTMLElement;
      return { labelZ: Number(getComputedStyle(label).zIndex), keyZ: Number(getComputedStyle(key).zIndex) };
    });
    expect(ukLayerOrder.labelZ).toBeLessThan(ukLayerOrder.keyZ);

    // US zoom keeps the American labels readable and still below markers.
    await seekTimelineToDate(page, '1776-07-01');
    await expect
      .poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 3_000 })
      .toBe(1776);
    await page.locator('[data-testid="map-view-us"]').click();
    await expect
      .poll(async () => (await readHistoryMapState(page)).visibleLabelNames.includes('UNITED STATES'), { timeout: 4_000 })
      .toBe(true);
    const usState = await readHistoryMapState(page);
    expect(usState.visibleLabelNames).toContain('UNITED STATES');
    expect(usState.labelMarkerOverlaps).toEqual([]);
    // Event markers and focused key markers remain interactive/topmost while labels are on.
    await expect(page.locator('[data-testid="map-zoom-in"]')).toBeEnabled();
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('1753 keeps the European gallery and 1845 UK zoom keeps polygons, internal regions and labels', async () => {
  const context = await launchAtlas();
  const { page } = context;
  const stage = page.locator('[data-testid="map-stage"]');
  // Soft key-place labels are intentionally allowed to yield (data-label-collapsed)
  // to polity labels. Their trailing collision pass can lag a frame under load;
  // hard marker dots/event markers and polity-label overlaps remain strict.
  const hardMarkerOverlaps = (state: Awaited<ReturnType<typeof readHistoryMapState>>) =>
    state.labelMarkerOverlaps.filter((entry) => !/ -> key-place-.*-label$/.test(entry));
  try {
    await seekTimelineToDate(page, '1753-07-01');
    await expect
      .poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 3_000 })
      .toBe(1753);
    const overview = await readHistoryMapState(page);
    for (const id of [
      'great-britain-1707', 'ireland-1600', 'france-1600', 'spain-1600', 'portugal-1600',
      'dutch-republic', 'sweden-1600', 'denmark-norway', 'prussia-1701', 'habsburg-monarchy',
      'poland-lithuania', 'ottoman-empire', 'new-france', 'british-colonies', 'new-spain', 'indigenous-regions',
    ]) {
      expect(overview.activeTerritoryIds, `${id} polygon`).toContain(id);
      expect(overview.visibleLabelIds, `${id} label`).toContain(id);
    }
    expect(hardMarkerOverlaps(overview)).toEqual([]);
    expect(overview.labelLabelOverlaps).toEqual([]);
    await expect(page.locator('[data-testid="territory-empty-notice"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="territory-empty-note"]')).toHaveCount(0);

    await seekTimelineToDate(page, '1845-07-01');
    await expect
      .poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 3_000 })
      .toBe(1845);
    const beforeUk = await readHistoryMapState(page);
    for (const id of ['united-kingdom-1801', 'united-states-1819', 'british-north-america', 'france-1600', 'prussia-1701']) {
      expect(beforeUk.activeTerritoryIds, id).toContain(id);
    }
    await page.locator('[data-testid="map-view-uk"]').click();
    await expect.poll(async () => Number(await stage.getAttribute('data-map-zoom')), { timeout: 4_000 }).toBeGreaterThan(4.35);
    await page.waitForTimeout(300);
    await expect(stage).toHaveAttribute('data-active-internal-region-ids', /england-in-union/);
    await expect(stage).toHaveAttribute('data-active-internal-region-ids', /scotland-in-union/);
    await expect(stage).toHaveAttribute('data-active-internal-region-ids', /wales-in-union/);
    await expect(stage).toHaveAttribute('data-active-internal-region-ids', /ireland-in-uk/);
    const ukView = await readHistoryMapState(page);
    expect(ukView.visibleLabelNames).toContain('UNITED KINGDOM');
    expect(ukView.activeTerritoryIds).toEqual(beforeUk.activeTerritoryIds);
    expect(hardMarkerOverlaps(ukView)).toEqual([]);
    expect(ukView.labelLabelOverlaps).toEqual([]);
    await expect(page.locator('[data-testid="territory-empty-notice"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="territory-empty-note"]')).toHaveCount(0);

    await page.locator('[data-testid="map-zoom-in"]').click();
    await expect.poll(async () => Number(await stage.getAttribute('data-map-zoom')), { timeout: 4_000 }).toBeGreaterThan(5.37);
    // Give the trailing 48ms label-collision pass and its rAF time to collapse
    // the soft city label before sampling overlaps at the new zoom.
    await page.waitForTimeout(800);
    await expect
      .poll(async () => (await readHistoryMapState(page)).visibleLabelIds, { timeout: 4_000 })
      .toEqual(expect.arrayContaining(['england-in-union', 'scotland-in-union', 'wales-in-union', 'ireland-in-uk']));
    const detailView = await readHistoryMapState(page);
    expect(detailView.visibleLabelIds).toEqual(
      expect.arrayContaining(['england-in-union', 'scotland-in-union', 'wales-in-union', 'ireland-in-uk', 'united-kingdom-1801']),
    );
    expect(detailView.visibleLabelNames).toContain('UNITED KINGDOM OF GREAT BRITAIN AND IRELAND');
    await expect.poll(async () => hardMarkerOverlaps(await readHistoryMapState(page)), { timeout: 3_000 }).toEqual([]);
    await expect.poll(async () => (await readHistoryMapState(page)).labelLabelOverlaps, { timeout: 3_000 }).toEqual([]);
    expect(detailView.activeTerritoryIds).toEqual(beforeUk.activeTerritoryIds);
    await expect.poll(async () => hardMarkerOverlaps(await readHistoryMapState(page)), { timeout: 3_000 }).toEqual([]);
    await expect.poll(async () => (await readHistoryMapState(page)).labelLabelOverlaps, { timeout: 3_000 }).toEqual([]);
    for (let step = 0; step < 2; step += 1) {
      await page.locator('[data-testid="map-zoom-in"]').click();
      await page.waitForTimeout(500);
    }
    await expect.poll(async () => Number(await stage.getAttribute('data-map-zoom')), { timeout: 4_000 }).toBeGreaterThan(7);
    const cityZoom = await readHistoryMapState(page);
    expect(cityZoom.activeTerritoryIds).toEqual(beforeUk.activeTerritoryIds);
    expect(cityZoom.activeTerritoryCount).toBeGreaterThan(10);
    expect(cityZoom.visibleLabelIds.length).toBeGreaterThan(0);
    await expect.poll(async () => hardMarkerOverlaps(await readHistoryMapState(page)), { timeout: 3_000 }).toEqual([]);
    await expect.poll(async () => (await readHistoryMapState(page)).labelLabelOverlaps, { timeout: 3_000 }).toEqual([]);
    await expect(page.locator('[data-testid="territory-empty-notice"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="territory-empty-note"]')).toHaveCount(0);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('1848 Europe fills the systematic coverage handoffs while global land fallback stays active', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    await seekTimelineToDate(page, '1848-07-01');
    const stage = page.locator('[data-testid="map-stage"]');
    await expect.poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 3_000 }).toBe(1848);
    await expect(stage).toHaveAttribute('data-active-land-fallback-count', '7');
    const overview = await readHistoryMapState(page);
    expect(overview.activeTerritoryIds).toEqual(
      expect.arrayContaining([
        'sweden-norway-1814',
        'denmark-1814',
        'netherlands-1831',
        'belgium-1839',
        'luxembourg-1839',
        'switzerland-1600',
        'prussia-1701',
        'austrian-empire',
        'german-confederation',
        'italian-states-1815',
        'greece-1830',
        'ottoman-balkans-1830',
        'russian-empire-imperial',
        'united-kingdom-1801',
        'united-states-1848',
      ]),
    );
    expect(overview.visibleLabelNames).toEqual(
      expect.arrayContaining([
        'UNITED KINGDOM',
        'FRANCE',
        'PRUSSIA',
        'AUSTRIAN EMPIRE',
        'OTTOMAN EMPIRE',
        'ITALIAN STATES',
        'SWEDEN–NORWAY',
        'GREECE',
        'UNDIVIDED LAND · AFRICA',
      ]),
    );
    expect(overview.labelMarkerOverlaps).toEqual([]);
    expect(overview.labelLabelOverlaps).toEqual([]);

    await page.locator('[data-testid="map-view-uk"]').click();
    await expect
      .poll(async () => (await readHistoryMapState(page)).visibleLabelNames, { timeout: 4_000 })
      .toEqual(expect.arrayContaining(['NETHERLANDS', 'BELGIUM', 'LUXEMBOURG', 'SWEDEN–NORWAY', 'GERMAN CONFEDERATION']));
    const ukView = await readHistoryMapState(page);
    await expect(stage).toHaveAttribute('data-active-land-fallback-count', '7');
    expect(ukView.activeTerritoryIds).toEqual(overview.activeTerritoryIds);
    expect(ukView.labelMarkerOverlaps).toEqual([]);
    expect(ukView.labelLabelOverlaps).toEqual([]);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('v12 territory card: readable Chinese overview card, no technical jargon, source drawer/Esc, and fallback/common polities fit', async () => {
  test.setTimeout(120_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const note = page.locator('[data-testid="territory-note"]');
    const cardSnapshot = () =>
      page.evaluate(() => {
        const q = (selector: string) => document.querySelector<HTMLElement>(selector);
        const rect = (selector: string) => {
          const element = q(selector);
          if (!element) return null;
          const r = element.getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
        };
        const style = (testId: string) => {
          const element = q(`[data-testid="${testId}"]`);
          if (!element) return null;
          const computed = getComputedStyle(element);
          return { fontSize: Number.parseFloat(computed.fontSize), lineHeight: Number.parseFloat(computed.lineHeight) };
        };
        const noteRect = rect('.territory-note');
        const mapRect = rect('[data-testid="map-canvas"]');
        const region = rect('.map-region-switch');
        const overlaps = (a: typeof noteRect, b: typeof noteRect) =>
          Boolean(a && b && a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5);
        const noteElement = q('.territory-note');
        return {
          noteRect,
          insideMap: Boolean(noteRect && mapRect && noteRect.left >= mapRect.left - 1 && noteRect.top >= mapRect.top - 1 && noteRect.right <= mapRect.right + 1 && noteRect.bottom <= mapRect.bottom + 1),
          overlapsRegionButtons: overlaps(noteRect, region),
          noHorizontalOverflow: Boolean(noteElement && noteElement.scrollWidth <= noteElement.clientWidth + 1),
          noVerticalOverflow: Boolean(noteElement && noteElement.scrollHeight <= noteElement.clientHeight + 1),
          styles: {
            kicker: style('territory-note-kicker'),
            zh: style('territory-note-title-zh'),
            en: style('territory-note-title-en'),
            meta: style('territory-note-meta'),
            overview: style('territory-note-overview'),
            link: style('territory-source-link'),
          },
        };
      });
    const expectFits = async (label: string) => {
      const snapshot = await cardSnapshot();
      expect(snapshot.noteRect, label).not.toBeNull();
      expect(snapshot.insideMap, `${label} inside map`).toBe(true);
      expect(snapshot.overlapsRegionButtons, `${label} overlaps region buttons`).toBe(false);
      expect(snapshot.noHorizontalOverflow, `${label} horizontal overflow`).toBe(true);
      expect(snapshot.noVerticalOverflow, `${label} vertical overflow`).toBe(true);
      expect(snapshot.noteRect!.width, label).toBeGreaterThan(300);
      expect(snapshot.noteRect!.height, label).toBeGreaterThan(140);
    };

    await clickTerritoryByAnchor(page, 'great-britain-1707', '1776-07-01');
    await expect(note.locator('[data-testid="territory-note-kicker"]')).toHaveText('历史政区');
    await expect(note.locator('[data-testid="territory-note-title-zh"]')).toHaveText('大不列颠王国');
    await expect(note.locator('[data-testid="territory-note-title-en"]')).toHaveText('GREAT BRITAIN');
    await expect(note.locator('[data-testid="territory-note-meta"]')).toHaveText('1707–1800 · 王国');
    const gbOverview = note.locator('[data-testid="territory-note-overview"]');
    await expect(gbOverview).toContainText('1707年英格兰与苏格兰合并');
    expect((await gbOverview.innerText()).trim().length).toBeGreaterThanOrEqual(35);
    expect((await gbOverview.innerText()).trim().length).toBeLessThanOrEqual(90);
    const mainText = await page.evaluate(() => {
      const noteEl = document.querySelector('[data-testid="territory-note"]');
      return [
        '[data-testid="territory-note-kicker"]',
        '[data-testid="territory-note-title-zh"]',
        '[data-testid="territory-note-title-en"]',
        '[data-testid="territory-note-meta"]',
        '[data-testid="territory-note-overview"]',
        '[data-testid="territory-source-link"]',
      ]
        .map((selector) => noteEl?.querySelector(selector)?.textContent ?? '')
        .join(' ');
    });
    expect(mainText).not.toMatch(/SEED|source_status|GeoJSON|非精确边界|来源待核|简化/i);
    expect(mainText).toContain('了解更多');
    const gbStyles = (await cardSnapshot()).styles;
    expect(gbStyles.kicker!.fontSize).toBeGreaterThanOrEqual(11);
    expect(gbStyles.kicker!.fontSize).toBeLessThanOrEqual(12);
    expect(gbStyles.zh!.fontSize).toBeGreaterThanOrEqual(20);
    expect(gbStyles.zh!.fontSize).toBeLessThanOrEqual(22);
    expect(gbStyles.en!.fontSize).toBeGreaterThanOrEqual(12);
    expect(gbStyles.en!.fontSize).toBeLessThanOrEqual(13);
    expect(gbStyles.meta!.fontSize).toBeGreaterThanOrEqual(12);
    expect(gbStyles.meta!.fontSize).toBeLessThanOrEqual(13);
    expect(gbStyles.overview!.fontSize).toBeGreaterThanOrEqual(14);
    expect(gbStyles.overview!.fontSize).toBeLessThanOrEqual(15);
    expect(gbStyles.overview!.lineHeight / gbStyles.overview!.fontSize).toBeGreaterThanOrEqual(1.55);
    expect(gbStyles.overview!.lineHeight / gbStyles.overview!.fontSize).toBeLessThanOrEqual(1.65);
    expect(gbStyles.link!.fontSize).toBeGreaterThanOrEqual(13);
    expect(gbStyles.link!.fontSize).toBeLessThanOrEqual(14);
    await expectFits('Great Britain 1776');

    // Learn more opens the in-card offline source drawer. Escape closes the
    // drawer first and the card on the next press; close buttons also work.
    const sourceLink = page.locator('[data-testid="territory-source-link"]');
    await expect(sourceLink).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[data-testid="territory-source-panel"]')).toHaveCount(0);
    const chevronStyle = async () =>
      sourceLink.evaluate((link) => {
        const svg = link.querySelector<SVGSVGElement>('.territory-source-chevron svg');
        const path = svg?.querySelector('path');
        const label = link.querySelector<HTMLElement>('.territory-source-label');
        const icon = link.querySelector<HTMLElement>('.territory-source-chevron');
        return {
          exists: Boolean(svg && path && label && icon),
          viewBox: svg?.getAttribute('viewBox') ?? '',
          attrWidth: svg?.getAttribute('width') ?? '',
          attrHeight: svg?.getAttribute('height') ?? '',
          computedWidth: svg ? Number.parseFloat(getComputedStyle(svg).width) : 0,
          computedHeight: svg ? Number.parseFloat(getComputedStyle(svg).height) : 0,
          flexShrink: icon ? getComputedStyle(icon).flexShrink : '',
          display: icon ? getComputedStyle(icon).display : '',
          fill: svg?.getAttribute('fill') ?? '',
          stroke: path?.getAttribute('stroke') ?? '',
          strokeWidth: path?.getAttribute('stroke-width') ?? '',
          linecap: path?.getAttribute('stroke-linecap') ?? '',
          linejoin: path?.getAttribute('stroke-linejoin') ?? '',
          buttonDecoration: getComputedStyle(link).textDecorationLine,
          labelDecoration: label ? getComputedStyle(label).textDecorationLine : '',
          iconDecoration: icon ? getComputedStyle(icon).textDecorationLine : '',
          iconClass: icon?.className ?? '',
          transform: icon ? getComputedStyle(icon).transform : '',
          text: link.textContent?.trim() ?? '',
        };
      });
    const closedChevron = await chevronStyle();
    expect(closedChevron.exists).toBe(true);
    expect(closedChevron.viewBox).toBe('0 0 16 16');
    expect(closedChevron.attrWidth).toBe('13');
    expect(closedChevron.attrHeight).toBe('13');
    expect(closedChevron.computedWidth).toBeCloseTo(13, 1);
    expect(closedChevron.computedHeight).toBeCloseTo(13, 1);
    expect(closedChevron.flexShrink).toBe('0');
    expect(closedChevron.display).toBe('flex');
    expect(closedChevron.fill).toBe('none');
    expect(closedChevron.stroke).toBe('currentColor');
    expect(closedChevron.strokeWidth).toBe('1.8');
    expect(closedChevron.linecap).toBe('round');
    expect(closedChevron.linejoin).toBe('round');
    expect(closedChevron.buttonDecoration).toBe('none');
    expect(closedChevron.labelDecoration).toBe('underline');
    expect(closedChevron.iconDecoration).toBe('none');
    expect(closedChevron.iconClass).not.toContain('is-open');
    expect(closedChevron.transform === 'none' || closedChevron.transform === 'matrix(1, 0, 0, 1, 0, 0)').toBe(true);
    expect(closedChevron.text).toContain('了解更多');
    expect(closedChevron.text).not.toContain('⌃');
    expect(closedChevron.text).not.toContain('⌄');
    await sourceLink.click();
    const sourcePanel = page.locator('[data-testid="territory-source-panel"]');
    await expect(sourcePanel).toBeVisible();
    await expect(sourceLink).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(async () => (await chevronStyle()).iconClass).toContain('is-open');
    await expect
      .poll(async () => (await chevronStyle()).transform)
      .toBe('matrix(-1, 0, 0, -1, 0, 0)');
    await expect(sourcePanel).toContainText('来源与示意说明');
    await expect(sourcePanel).toContainText('非精确边界');
    await expect(sourcePanel).toContainText('source_status=seed');
    await expect(sourcePanel).toContainText('GeoJSON');
    await expect(sourcePanel).toContainText('https://en.wikipedia.org/wiki/Kingdom_of_Great_Britain');
    await expectFits('Great Britain source drawer');
    await page.keyboard.press('Escape');
    await expect(sourcePanel).toHaveCount(0);
    await expect(note).toBeVisible();
    await sourceLink.click();
    await page.locator('[data-testid="territory-source-close"]').click();
    await expect(sourcePanel).toHaveCount(0);
    await expect(note).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(note).toHaveCount(0);

    // France, Austrian Netherlands and the 1801 United Kingdom all show
    // readable historical overviews and fit without overlapping map buttons.
    await clickTerritoryByAnchor(page, 'france-1600', '1776-07-01');
    await expect(note.locator('[data-testid="territory-note-kicker"]')).toHaveText('历史政区');
    await expect(note.locator('[data-testid="territory-note-title-zh"]')).toHaveText('法国');
    await expect(note.locator('[data-testid="territory-note-meta"]')).toHaveText('1600–2025 · 王国');
    await expect(note.locator('[data-testid="territory-note-overview"]')).toContainText('波旁王朝');
    await expectFits('France 1776');
    await page.locator('[data-testid="territory-note-close"]').click();
    await expect(note).toHaveCount(0);

    await clickTerritoryByAnchor(page, 'austrian-netherlands', '1776-07-01');
    await expect(note.locator('[data-testid="territory-note-kicker"]')).toHaveText('历史政区');
    await expect(note.locator('[data-testid="territory-note-title-zh"]')).toHaveText('奥属尼德兰');
    await expect(note.locator('[data-testid="territory-note-meta"]')).toHaveText('1714–1794 · 行省');
    await expect(note.locator('[data-testid="territory-note-overview"]')).toContainText('奥地利哈布斯堡王朝');
    await expectFits('Austrian Netherlands 1776');
    await page.locator('[data-testid="territory-note-close"]').click();

    await clickTerritoryByAnchor(page, 'united-kingdom-1801', '1801-07-01');
    await expect(note.locator('[data-testid="territory-note-kicker"]')).toHaveText('历史政区');
    await expect(note.locator('[data-testid="territory-note-title-zh"]')).toHaveText('联合王国');
    await expect(note.locator('[data-testid="territory-note-title-en"]')).toHaveText('UNITED KINGDOM');
    await expect(note.locator('[data-testid="territory-note-meta"]')).toHaveText('1801–1921 · 王国');
    await expect(note.locator('[data-testid="territory-note-overview"]')).toContainText('1801年大不列颠与爱尔兰合并');
    await expectFits('United Kingdom 1801');
    await page.locator('[data-testid="territory-note-close"]').click();

    // Undivided land fallback is clickable too, uses the exact generic short
    // overview and shows a neutral historical-territory kicker.
    await clickTerritoryByAnchor(page, 'land-fallback-africa', '1776-07-01');
    await expect(note.locator('[data-testid="territory-note-kicker"]')).toHaveText('历史疆域');
    await expect(note.locator('[data-testid="territory-note-title-zh"]')).toContainText('未细分陆地');
    await expect(note.locator('[data-testid="territory-note-meta"]')).toHaveText('1600–至今 · 未细分区域');
    await expect(note.locator('[data-testid="territory-note-overview"]')).toHaveText(
      '该时期此区域以示意覆盖显示，暂无更细分的独立政区资料。',
    );
    await expect(note.locator('[data-testid="territory-source-link"]')).toContainText('了解更多');
    await expectFits('Africa land fallback');
    await note.locator('[data-testid="territory-source-link"]').click();
    await expect(sourcePanel).toContainText('https://www.naturalearthdata.com/');
    await expect(sourcePanel).toContainText('source_status=seed');
    await note.locator('[data-testid="territory-source-close"]').click();
    await page.locator('[data-testid="territory-note-close"]').click();
    await expect(note).toHaveCount(0);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('clicking a schematic territory shows its source note; layer switches persist after reload', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    await seekTimelineToDate(page, '1654-07-01');
    const newFranceLabel = page.locator('[data-testid="map-label-new-france"][data-visible="true"]');
    await expect(newFranceLabel).toBeVisible({ timeout: 4_000 });
    const labelBox = await newFranceLabel.boundingBox();
    if (!labelBox) throw new Error('New France label has no box');
    await page.mouse.click(labelBox.x + labelBox.width / 2, labelBox.y + labelBox.height / 2);
    const note = page.locator('[data-testid="territory-note"]');
    await expect(note).toBeVisible();
    await expect(note).toContainText('新法兰西');
    await expect(note).toContainText('NEW FRANCE');
    await expect(note.locator('[data-testid="territory-note-kicker"]')).toHaveText('历史政区');
    await expect(note.locator('[data-testid="territory-note-overview"]')).toContainText('法国在北美建立的殖民地');
    await expect(note).not.toContainText('source_status');
    await expect(note).not.toContainText('SEED');
    await expect(note).not.toContainText('GeoJSON');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="event-detail"]')).toHaveCount(0);
    const sourceLink = page.locator('[data-testid="territory-source-link"]');
    await expect(sourceLink).toContainText('了解更多');
    await expect(sourceLink).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[data-testid="territory-source-panel"]')).toHaveCount(0);
    await sourceLink.click();
    const sourcePanel = page.locator('[data-testid="territory-source-panel"]');
    await expect(sourcePanel).toBeVisible();
    await expect(sourceLink).toHaveAttribute('aria-expanded', 'true');
    await expect(sourcePanel).toContainText('示意');
    await expect(sourcePanel).toContainText('source_status=seed');
    await expect(sourcePanel).toContainText('非精确边界');
    await expect(sourcePanel).toContainText('https://en.wikipedia.org/wiki/New_France');
    await page.locator('[data-testid="territory-source-close"]').click();
    await expect(sourcePanel).toHaveCount(0);
    await expect(note).toBeVisible();
    await page.locator('[data-testid="territory-note-close"]').click();
    await expect(note).toHaveCount(0);

    await setKeyDockExpanded(page, true);
    const stage = page.locator('[data-testid="map-stage"]');
    await expect(page.locator('[data-testid="map-layer-labels"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-testid="map-layer-labels"]').click();
    await expect(page.locator('[data-testid="map-layer-labels"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(stage).toHaveAttribute('data-map-layer-labels', 'off');
    await expect(page.locator('[data-testid^="map-label-"][data-visible="true"]')).toHaveCount(0);
    await page.locator('[data-testid="map-layer-territories"]').click();
    await expect(stage).toHaveAttribute('data-map-layer-territories', 'off');
    await expect(page.locator('[data-testid="territory-empty-notice"]')).toHaveCount(0);
    // Modern reference boundaries are off by default; switch them on to check
    // the optional dotted overlay, then off again so the reload state is all-off.
    await expect(page.locator('[data-testid="map-layer-modern-boundaries"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(stage).toHaveAttribute('data-map-layer-modern-boundaries', 'off');
    await page.locator('[data-testid="map-layer-modern-boundaries"]').click();
    await expect(stage).toHaveAttribute('data-map-layer-modern-boundaries', 'on');
    await page.locator('[data-testid="map-layer-modern-boundaries"]').click();
    await expect(stage).toHaveAttribute('data-map-layer-modern-boundaries', 'off');
    // With territories off, clicking the same sea/land point must not open a note.
    await page.mouse.click(labelBox.x + labelBox.width / 2, labelBox.y + labelBox.height / 2);
    await expect(note).toHaveCount(0);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAtlasReady(context);
    for (const [testId, attr] of [
      ['map-layer-labels', 'data-map-layer-labels'],
      ['map-layer-territories', 'data-map-layer-territories'],
      ['map-layer-modern-boundaries', 'data-map-layer-modern-boundaries'],
    ] as const) {
      await expect(page.locator(`[data-testid="${testId}"]`), testId).toHaveAttribute('aria-pressed', 'false');
      await expect(page.locator('[data-testid="map-stage"]'), attr).toHaveAttribute(attr, 'off');
    }
    await expect(page.locator('[data-testid^="map-label-"][data-visible="true"]')).toHaveCount(0);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('1630 high zoom keeps formal polity names, priority cities and dynamic interior anchors in England/Low Countries/France', async () => {
  test.setTimeout(120_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const stage = page.locator('[data-testid="map-stage"]');
    const search = page.locator('[data-testid="search-input"]');
    const names = async () => (await readHistoryMapState(page)).visibleLabelNames;
    const zoom = async () => Number(await stage.getAttribute('data-map-zoom'));
    const dynamicLabels = async () => Number(await stage.getAttribute('data-dynamic-map-labels') ?? '0');
    await seekTimelineToDate(page, '1630-07-01');
    await expect.poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 4_000 }).toBe(1630);

    await search.fill('London');
    await page.locator('[data-testid="search-result-place-london"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeGreaterThanOrEqual(5.95);
    await expect.poll(zoom, { timeout: 6_000 }).toBeLessThan(6.05);
    await expect
      .poll(names, { timeout: 6_000 })
      .toEqual(expect.arrayContaining(['KINGDOM OF ENGLAND', 'KINGDOM OF FRANCE', 'SPANISH NETHERLANDS']));
    const london6 = await readHistoryMapState(page);
    expect(london6.visibleLabelIds).toEqual(expect.arrayContaining(['england-1600', 'france-1600', 'spanish-netherlands']));
    expect(london6.labelMarkerOverlaps).toEqual([]);
    expect(london6.labelLabelOverlaps).toEqual([]);
    expect(await readVisibleCityLabelTexts(page)).toEqual(expect.arrayContaining(['伦敦', '牛津', '剑桥']));

    await page.locator('[data-testid="map-zoom-in"]').click();
    await expect.poll(zoom, { timeout: 5_000 }).toBeGreaterThanOrEqual(6.95);
    await expect.poll(names, { timeout: 5_000 }).toContain('KINGDOM OF ENGLAND');
    const london7 = await readHistoryMapState(page);
    expect(london7.labelMarkerOverlaps).toEqual([]);
    expect(london7.labelLabelOverlaps).toEqual([]);
    expect(await readVisibleCityLabelTexts(page)).toEqual(expect.arrayContaining(['伦敦', '牛津', '剑桥']));

    for (let step = 0; step < 3; step += 1) await page.locator('[data-testid="map-zoom-in"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeGreaterThanOrEqual(9.95);
    await expect.poll(names, { timeout: 5_000 }).toContain('KINGDOM OF ENGLAND');
    const england10 = await readHistoryMapState(page);
    expect(england10.visibleLabelIds).toContain('england-1600');
    expect(england10.labelMarkerOverlaps).toEqual([]);
    expect(england10.labelLabelOverlaps).toEqual([]);
    expect(await readVisibleCityLabelTexts(page)).toContain('伦敦');

    await page.locator('[data-testid="map-reset-view"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeLessThan(3.1);
    await search.fill('Ghent');
    await page.locator('[data-testid="search-result-place-ghent"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeGreaterThanOrEqual(5.95);
    await expect
      .poll(names, { timeout: 6_000 })
      .toEqual(expect.arrayContaining(['KINGDOM OF ENGLAND', 'KINGDOM OF FRANCE', 'DUTCH REPUBLIC', 'SPANISH NETHERLANDS']));
    const ghent6 = await readHistoryMapState(page);
    expect(ghent6.labelMarkerOverlaps).toEqual([]);
    expect(ghent6.labelLabelOverlaps).toEqual([]);
    expect(await dynamicLabels()).toBeGreaterThan(0);
    for (let step = 0; step < 2; step += 1) await page.locator('[data-testid="map-zoom-in"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeGreaterThanOrEqual(7.95);
    await expect
      .poll(names, { timeout: 5_000 })
      .toEqual(expect.arrayContaining(['DUTCH REPUBLIC', 'SPANISH NETHERLANDS', 'KINGDOM OF FRANCE']));
    const ghent8 = await readHistoryMapState(page);
    expect(ghent8.labelMarkerOverlaps).toEqual([]);
    expect(ghent8.labelLabelOverlaps).toEqual([]);
    expect(await dynamicLabels()).toBeGreaterThan(0);

    await page.locator('[data-testid="map-reset-view"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeLessThan(3.1);
    await search.fill('Paris');
    await page.locator('[data-testid="search-result-place-paris"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeGreaterThanOrEqual(5.95);
    for (let step = 0; step < 2; step += 1) await page.locator('[data-testid="map-zoom-in"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeGreaterThanOrEqual(7.95);
    await expect.poll(names, { timeout: 5_000 }).toContain('KINGDOM OF FRANCE');
    expect((await readHistoryMapState(page)).labelMarkerOverlaps).toEqual([]);

    await page.locator('[data-testid="map-reset-view"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeLessThan(3.1);
    await search.fill('Bristol');
    await page.locator('[data-testid="search-result-place-bristol"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeGreaterThanOrEqual(5.95);
    for (let step = 0; step < 6; step += 1) await page.locator('[data-testid="map-zoom-in"]').click();
    await expect.poll(zoom, { timeout: 8_000 }).toBeGreaterThanOrEqual(11.95);
    await expect.poll(names, { timeout: 5_000 }).toContain('KINGDOM OF ENGLAND');
    const bristol12 = await readHistoryMapState(page);
    const englandAtMaxZoom = page.locator('[data-map-label="england-1600"][data-visible="true"]');
    await expect(englandAtMaxZoom).toHaveAttribute('data-anchor-mode', 'dynamic');
    await expect(englandAtMaxZoom).toHaveAttribute('data-anchor-index', /^dynamic-/);
    expect(bristol12.labelMarkerOverlaps).toEqual([]);
    expect(bristol12.labelLabelOverlaps).toEqual([]);
    expect(await readVisibleCityLabelTexts(page)).toContain('布里斯托');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('formal polity labels persist at regional/city zoom across 1707, 1762, 1801, 1848, 1922 and 2025 including North America', async () => {
  test.setTimeout(105_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const stage = page.locator('[data-testid="map-stage"]');
    const search = page.locator('[data-testid="search-input"]');
    const names = async () => (await readHistoryMapState(page)).visibleLabelNames;
    const zoom = async () => Number(await stage.getAttribute('data-map-zoom'));
    const cases = [
      { year: 1707, id: 'great-britain-1707', name: 'KINGDOM OF GREAT BRITAIN' },
      { year: 1762, id: 'great-britain-1707', name: 'KINGDOM OF GREAT BRITAIN' },
      { year: 1801, id: 'united-kingdom-1801', name: 'UNITED KINGDOM OF GREAT BRITAIN AND IRELAND' },
      { year: 1848, id: 'united-kingdom-1801', name: 'UNITED KINGDOM OF GREAT BRITAIN AND IRELAND' },
      { year: 1922, id: 'united-kingdom-1922', name: 'UNITED KINGDOM OF GREAT BRITAIN AND NORTHERN IRELAND' },
      { year: 2025, id: 'united-kingdom-1922', name: 'UNITED KINGDOM OF GREAT BRITAIN AND NORTHERN IRELAND' },
    ];
    await seekTimelineToDate(page, '1707-07-01');
    await expect.poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 4_000 }).toBe(1707);
    await search.fill('London');
    await page.locator('[data-testid="search-result-place-london"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeGreaterThanOrEqual(5.95);
    await expect.poll(names, { timeout: 6_000 }).toContain('KINGDOM OF GREAT BRITAIN');
    for (const [index, item] of cases.entries()) {
      if (index > 0) {
        await seekTimelineToDate(page, `${item.year}-07-01`);
        await expect.poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 4_000 }).toBe(item.year);
      }
      await expect.poll(names, { timeout: 5_000 }).toContain(item.name);
      const state = await readHistoryMapState(page);
      expect(state.visibleLabelIds, `${item.year} ${item.id}`).toContain(item.id);
      expect(state.labelMarkerOverlaps, `${item.year} marker overlaps`).toEqual([]);
      expect(state.labelLabelOverlaps, `${item.year} label overlaps`).toEqual([]);
      expect(await readVisibleCityLabelTexts(page), `${item.year} London`).toContain('伦敦');
    }

    await search.fill('New York');
    await page.locator('[data-testid="search-result-place-new-york"]').click();
    await expect.poll(zoom, { timeout: 6_000 }).toBeGreaterThanOrEqual(5.95);
    await expect.poll(names, { timeout: 6_000 }).toContain('UNITED STATES');
    const newYork2025 = await readHistoryMapState(page);
    expect(newYork2025.visibleLabelIds).toContain('united-states-1865');
    expect(newYork2025.labelMarkerOverlaps).toEqual([]);
    expect(newYork2025.labelLabelOverlaps).toEqual([]);
    expect(await readVisibleCityLabelTexts(page)).toContain('纽约');

    await seekTimelineToDate(page, '1922-07-01');
    await expect.poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 4_000 }).toBe(1922);
    await expect.poll(names, { timeout: 5_000 }).toContain('UNITED STATES');
    const newYork1922 = await readHistoryMapState(page);
    expect(newYork1922.visibleLabelIds).toContain('united-states-1865');
    expect(newYork1922.labelMarkerOverlaps).toEqual([]);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('Alaska and Hawaii switch eras in US view; Alaska/Hawaii belong to the US in 1997 and the indigenous overlay is absent', async () => {
  test.setTimeout(120_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const stage = page.locator('[data-testid="map-stage"]');
    await page.locator('[data-testid="map-view-us"]').click();
    await expect
      .poll(async () => {
        const [lon, lat] = ((await stage.getAttribute('data-map-center')) ?? '').split(',').map(Number);
        return lon < -100 && lon > -150 && lat > 48 && Number(await stage.getAttribute('data-map-zoom')) < 2.5;
      }, { timeout: 6_000 })
      .toBe(true);
    await page.waitForTimeout(350);
    // 1654 early view: native Alaska/Hawaii placeholders exist, no modern US layer.
    await seekTimelineToDate(page, '1654-07-01');
    await expect.poll(async () => (await readHistoryMapState(page)).snapshotYear).toBe(1654);
    await expect.poll(async () => (await readHistoryMapState(page)).visibleLabelIds).toEqual(expect.arrayContaining(['alaska-indigenous', 'hawaii-indigenous', 'indigenous-regions']));
    await page.waitForTimeout(180);
    const early1654 = await readHistoryMapState(page);
    expect(early1654.activeTerritoryIds).not.toContain('united-states-1776');
    await expect.poll(async () => (await readHistoryMapState(page)).labelLabelOverlaps, { timeout: 3_000 }).toEqual([]);
    await expect.poll(async () => (await readHistoryMapState(page)).labelMarkerOverlaps, { timeout: 3_000 }).toEqual([]);
    await expect(stage).toHaveAttribute('data-active-indigenous-overlay-count', '1');
    const cases = [
      { year: 1741, ids: ['russian-america', 'hawaii-indigenous'], absent: ['alaska-us-district', 'alaska-state'], labels: ['russian-america', 'hawaii-indigenous'], overlay: 1 },
      { year: 1776, ids: ['russian-america', 'hawaii-indigenous'], absent: ['alaska-us-district', 'hawaii-kingdom'], labels: ['russian-america', 'hawaii-indigenous', 'united-states-1776'], overlay: 1 },
      { year: 1867, ids: ['alaska-us-district', 'hawaii-kingdom', 'united-states-1865'], absent: ['russian-america', 'indigenous-regions'], labels: ['alaska-us-district', 'hawaii-kingdom', 'united-states-1865'], overlay: 0 },
      { year: 1897, ids: ['alaska-us-district', 'hawaii-republic'], absent: ['hawaii-kingdom', 'hawaii-territory'], labels: ['alaska-us-district', 'hawaii-republic'], overlay: 0 },
      { year: 1898, ids: ['alaska-us-district', 'hawaii-territory'], absent: ['hawaii-republic', 'hawaii-state'], labels: ['alaska-us-district', 'hawaii-territory'], overlay: 0 },
      { year: 1941, ids: ['alaska-territory', 'hawaii-territory'], absent: ['alaska-state', 'russian-america'], labels: ['alaska-territory', 'hawaii-territory'], overlay: 0 },
      { year: 1959, ids: ['alaska-state', 'hawaii-state'], absent: ['alaska-territory', 'hawaii-territory'], labels: ['alaska-state', 'hawaii-state'], overlay: 0 },
      { year: 1997, ids: ['alaska-state', 'hawaii-state', 'united-states-1865'], absent: ['indigenous-regions', 'russian-america'], labels: ['alaska-state', 'hawaii-state', 'united-states-1865'], overlay: 0 },
      { year: 2025, ids: ['alaska-state', 'hawaii-state', 'united-states-1865'], absent: ['indigenous-regions'], labels: ['alaska-state', 'hawaii-state', 'united-states-1865'], overlay: 0 },
    ];
    for (const checkpoint of cases) {
      const year = checkpoint.year;
      await seekTimelineToDate(page, `${year}-07-01`);
      await expect.poll(async () => (await readHistoryMapState(page)).snapshotYear, { timeout: 4_000 }).toBe(year);
      await expect
        .poll(async () => (await readHistoryMapState(page)).visibleLabelIds, { timeout: 4_000 })
        .toEqual(expect.arrayContaining(checkpoint.labels));
      await page.waitForTimeout(120);
      const state = await readHistoryMapState(page);
      expect(state.activeTerritoryIds, `${year} active`).toEqual(expect.arrayContaining(checkpoint.ids));
      for (const id of checkpoint.absent) expect(state.activeTerritoryIds, `${year} absent ${id}`).not.toContain(id);
      for (const id of checkpoint.labels) expect(state.visibleLabelIds, `${year} label ${id}`).toContain(id);
      if (checkpoint.overlay === 0) {
        expect(state.visibleLabelNames, `${year} modern overlay label`).not.toContain('INDIGENOUS PEOPLES');
      }
      await expect.poll(async () => (await readHistoryMapState(page)).labelLabelOverlaps, { timeout: 3_000 }).toEqual([]);
      await expect.poll(async () => (await readHistoryMapState(page)).labelMarkerOverlaps, { timeout: 3_000 }).toEqual([]);
      await expect(stage).toHaveAttribute('data-active-indigenous-overlay-count', String(checkpoint.overlay));
      await expect(stage).toHaveAttribute('data-island-marker-count', '8');
    }

    // Year 1867: the Alaska purchase/transfer are real cards with US district wording.
    await seekTimelineToDate(page, '1867-07-01');
    await expect.poll(async () => (await readHistoryMapState(page)).snapshotYear).toBe(1867);
    for (const id of ['alaska-purchase-treaty', 'alaska-transfer-sitka']) {
      const card = page.locator(`[data-testid="stream-item"][data-event-id="${id}"]`);
      await expect(card, id).toHaveCount(1);
      expect(await card.locator('[data-testid="country-chip"]').textContent()).toContain('美国阿拉斯加属地/军区');
    }
    // 1898 annexation card and 1941 Pearl Harbor card are distinct and dated correctly.
    await seekTimelineToDate(page, '1898-07-01');
    await expect(page.locator('[data-testid="stream-item"][data-event-id="hawaii-annexation"] [data-testid="country-chip"]')).toContainText('美国夏威夷领地');
    await seekTimelineToDate(page, '1941-07-01');
    await expect(page.locator('[data-testid="stream-item"][data-event-id="pearl-harbor"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"][data-event-id="pearl-harbor"] [data-testid="country-chip"]')).toContainText('美国夏威夷领地');
    await seekTimelineToDate(page, '1959-07-01');
    await expect(page.locator('[data-testid="stream-item"][data-event-id="alaska-statehood"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"][data-event-id="hawaii-statehood"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"][data-event-id="alaska-statehood"] [data-testid="country-chip"]')).toContainText('美国阿拉斯加州');
    await expect(page.locator('[data-testid="stream-item"][data-event-id="hawaii-statehood"] [data-testid="country-chip"]')).toContainText('美国夏威夷州');

    // 1997 surface: no indigenous overlay id/label; all three US polities share one fill_color
    // in the generated data (verified in unit tests); island dots remain 8.
    await seekTimelineToDate(page, '1997-07-01');
    await expect.poll(async () => (await readHistoryMapState(page)).snapshotYear).toBe(1997);
    const state1997 = await readHistoryMapState(page);
    expect(state1997.activeTerritoryIds).toEqual(expect.arrayContaining(['united-states-1865', 'alaska-state', 'hawaii-state']));
    expect(state1997.activeTerritoryIds).not.toContain('indigenous-regions');
    expect(state1997.visibleLabelIds).toEqual(expect.arrayContaining(['united-states-1865', 'alaska-state', 'hawaii-state']));
    await expect(stage).toHaveAttribute('data-active-indigenous-overlay-count', '0');
    await expect(stage).toHaveAttribute('data-island-marker-count', '8');
    await expect(page.locator('[data-testid="map-view-uk"]')).toBeEnabled();
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('Alaska/Hawaii search resolves one canonical event per synonym and shows era-correct chips', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const search = page.locator('[data-testid="search-input"]');
    const eventIds = async () =>
      page.locator('[data-testid^="search-result-event-"]').evaluateAll((elements) =>
        elements.map((element) => (element.getAttribute('data-testid') ?? '').replace('search-result-event-', '')),
      );
    const queries = [
      ['阿拉斯加购买', ['alaska-purchase-treaty']],
      ['Alaska Purchase', ['alaska-purchase-treaty']],
      ['阿拉斯加建州', ['alaska-statehood']],
      ['Alaska Statehood', ['alaska-statehood']],
      ['珍珠港', ['pearl-harbor']],
      ['偷袭珍珠港', ['pearl-harbor']],
      ['Pearl Harbor attack', ['pearl-harbor']],
      ['Hawaii Statehood', ['hawaii-statehood']],
    ] as const;
    for (const [query, expected] of queries) {
      await search.fill(query);
      await expect.poll(eventIds, { timeout: 3_000 }).toEqual([...expected]);
      const ids = await eventIds();
      expect(new Set(ids).size, query).toBe(ids.length);
    }
    const chip = async () =>
      (await page.locator('[data-testid="event-detail"] [data-testid="country-chip"]').textContent())?.replace(/\s+/g, ' ').trim() ?? '';
    await search.fill('Bering expedition reaches Alaska');
    await page.locator('[data-testid="search-result-event-bering-expedition-alaska"]').click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Bering expedition reaches Alaska');
    expect(await chip()).toContain('俄属美洲（示意）');
    expect(await chip()).not.toContain('美国');
    await page.keyboard.press('Escape');
    await search.fill('Kamehameha I unifies the Hawaiian Islands');
    await page.locator('[data-testid="search-result-event-kamehameha-unifies-hawaii"]').click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Kamehameha I unifies the Hawaiian Islands');
    expect(await chip()).toContain('夏威夷王国');
    expect(await chip()).not.toContain('美国');
    await page.keyboard.press('Escape');
    await search.fill('Pearl Harbor attack');
    await page.locator('[data-testid="search-result-event-pearl-harbor"]').click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Attack on Pearl Harbor');
    expect(await chip()).toBe('美国夏威夷领地HI-TERR');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('timeline footer v11: window pill removed, horizontal event buttons/layout intact, and pointer/range focus never steals shortcuts', async () => {
  test.setTimeout(120_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const slider = page.locator('[data-testid="timeline-slider"]');
    const focusToggle = page.locator('[data-testid="event-focus-toggle"]');
    if ((await focusToggle.getAttribute('aria-pressed')) === 'true') await focusToggle.click();
    await expect(focusToggle).toHaveAttribute('aria-pressed', 'false');
    await page.locator('[data-testid="preset-1776"]').click();
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1776-01-01');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle');

    const activeIsBody = async () =>
      page.evaluate(() => document.activeElement === document.body || document.activeElement === document.documentElement);
    expect(await activeIsBody(), 'preset pointer click must blur').toBe(true);
    await expect(page.locator('[data-testid="current-window"]')).toHaveCount(0);
    await expect(page.locator('.timeline-window-pill')).toHaveCount(0);
    await expect(slider).toHaveAttribute('tabindex', '-1');
    await expect(slider).toHaveCSS('outline-style', 'none');
    expect(await slider.evaluate((element) => (element as HTMLInputElement).tabIndex)).toBe(-1);

    const layout = await page.evaluate(() => {
      const text = (selector: string) =>
        document.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
      const rectOf = (selector: string) => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) return null;
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height };
      };
      const overlap = (a: ReturnType<typeof rectOf>, b: ReturnType<typeof rectOf>) =>
        Boolean(a && b && a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5);
      const footer = rectOf('.timeline-dock');
      const prev = rectOf('[data-testid="prev-event"]');
      const next = rectOf('[data-testid="next-event"]');
      const dateReadout = rectOf('.date-readout');
      const statusMeta = rectOf('.timeline-status-meta');
      const controls = rectOf('.timeline-controls');
      const scrubber = rectOf('.scrubber-row');
      const presets = rectOf('.preset-row');
      const presetList = rectOf('.preset-list');
      const shortcuts = rectOf('.shortcut-hints');
      const dateBlock = rectOf('.timeline-date-block');
      const topChildren = Array.from(document.querySelectorAll<HTMLElement>('.timeline-top > *')).map((element) => {
        const rect = element.getBoundingClientRect();
        return { selector: element.className, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      });
      const overlaps: string[] = [];
      for (const [leftName, left, rightName, right] of [
        ['dateReadout', dateReadout, 'eventNav', rectOf('.timeline-event-nav')],
        ['dateReadout', dateReadout, 'statusMeta', statusMeta],
        ['eventNav', rectOf('.timeline-event-nav'), 'statusMeta', statusMeta],
        ['dateBlock', dateBlock, 'controls', controls],
        ['statusMeta', statusMeta, 'controls', controls],
        ['presetList', presetList, 'shortcuts', shortcuts],
      ] as const) {
        if (overlap(left, right)) overlaps.push(`${leftName}<->${rightName}`);
      }
      for (let i = 0; i < topChildren.length; i += 1) {
        for (let j = i + 1; j < topChildren.length; j += 1) {
          const a = topChildren[i];
          const b = topChildren[j];
          if (a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5) {
            overlaps.push(`${a.selector}<->${b.selector}`);
          }
        }
      }
      const buttons = Array.from(document.querySelectorAll<HTMLElement>('.timeline-dock button'))
        .filter((button) => (button.textContent?.trim().length ?? 0) > 0)
        .map((button) => {
          const rect = button.getBoundingClientRect();
          return {
            id: button.getAttribute('data-testid') ?? button.textContent?.trim() ?? '',
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
            width: rect.width,
            whiteSpace: getComputedStyle(button).whiteSpace,
          };
        });
      return {
        footerHasWindowText: text('.timeline-dock').includes('当前窗口'),
        navDirection: getComputedStyle(document.querySelector('.timeline-event-nav') as Element).flexDirection,
        navAlign: getComputedStyle(document.querySelector('.timeline-event-nav') as Element).alignItems,
        dateSubWhiteSpace: getComputedStyle(document.querySelector('.date-sub') as Element).whiteSpace,
        prev,
        next,
        prevText: text('[data-testid="prev-event"]'),
        nextText: text('[data-testid="next-event"]'),
        edges: Array.from(document.querySelectorAll('.scrubber-edge')).map((element) => element.textContent?.trim()),
        hint: text('[data-testid="timeline-window-hint"]'),
        speedUnit: text('[data-testid="speed-unit"]'),
        shortcutSpace: text('[data-testid="shortcut-space-hint"]'),
        shortcutArrows: text('[data-testid="shortcut-arrow-hint"]'),
        shortcutEvent: text('[data-testid="shortcut-event-hint"]'),
        shortcutWasd: text('[data-testid="shortcut-wasd-hint"]'),
        shortcutEsc: text('.shortcut-hints'),
        footer,
        scrubber,
        presets,
        statusMeta,
        controls,
        overlaps,
        topBottom: Math.max(...topChildren.map((item) => item.bottom)),
        buttons,
        allTopInsideFooter:
          footer !== null &&
          topChildren.every((item) => item.left >= footer.left - 1 && item.right <= footer.right + 1),
        toolsMatch:
          text('[data-testid="speed-1"]') === '1×' &&
          text('[data-testid="speed-0.25"]') === '0.25×' &&
          text('[data-testid="speed-4"]') === '4×' &&
          text('[data-testid="granularity-year"]') === '年' &&
          text('[data-testid="granularity-month"]') === '月' &&
          text('[data-testid="event-focus-toggle"]') === '关',
      };
    });
    expect(layout.footerHasWindowText).toBe(false);
    expect(layout.navDirection).toBe('row');
    expect(layout.navAlign).toBe('center');
    expect(layout.dateSubWhiteSpace).toBe('nowrap');
    expect(layout.prevText).toContain('上一事件');
    expect(layout.nextText).toContain('下一事件');
    expect(layout.prev).not.toBeNull();
    expect(layout.next).not.toBeNull();
    expect(Math.abs((layout.prev?.top ?? 0) - (layout.next?.top ?? 0))).toBeLessThan(1);
    expect(layout.next!.left).toBeGreaterThanOrEqual(layout.prev!.right + 4);
    expect(Math.abs(layout.prev!.height - 30)).toBeLessThan(1);
    expect(Math.abs(layout.next!.height - 30)).toBeLessThan(1);
    expect(layout.edges).toEqual(['1600', '2025']);
    expect(layout.hint).toBe('年粒度 · 自然年视窗');
    expect(layout.speedUnit).toBe('年/秒');
    expect(layout.shortcutSpace).toContain('Space');
    expect(layout.shortcutArrows).toContain('前后一年');
    expect(layout.shortcutArrows).toContain('←/→');
    expect(layout.shortcutEvent).toContain('上一/下一事件');
    expect(layout.shortcutEvent).toContain('Shift+←/→');
    expect(layout.shortcutWasd).toContain('移动地图');
    expect(layout.shortcutEsc).toContain('关闭面板');
    expect(layout.overlaps).toEqual([]);
    expect(layout.topBottom).toBeLessThanOrEqual((layout.scrubber?.top ?? 0) + 1);
    expect(layout.scrubber!.bottom).toBeLessThanOrEqual((layout.presets?.top ?? 0) + 1);
    expect(layout.allTopInsideFooter).toBe(true);
    expect(layout.toolsMatch).toBe(true);
    for (const button of layout.buttons) {
      expect(button.whiteSpace, button.id).toBe('nowrap');
      expect(button.left, `${button.id} left`).toBeGreaterThanOrEqual((layout.footer?.left ?? 0) - 1);
      expect(button.right, `${button.id} right`).toBeLessThanOrEqual((layout.footer?.right ?? 0) + 1);
    }

    // Minimum-window layout: responsive rules may hide secondary hints, but
    // date/status, horizontal event buttons, track, presets and controls must
    // remain inside the footer without overlapping or wrapping.
    const originalSize = await context.electronApp.evaluate(({ BrowserWindow }) => {
      const win = BrowserWindow.getAllWindows()[0];
      return win ? win.getSize() : [1480, 940];
    });
    await context.electronApp.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.setSize(1180, 740);
    });
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBeLessThan(1200);
    await page.waitForTimeout(300);
    const compact = await page.evaluate(() => {
      const rectOf = (selector: string) => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element || getComputedStyle(element).display === 'none') return null;
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height };
      };
      const overlap = (a: ReturnType<typeof rectOf>, b: ReturnType<typeof rectOf>) =>
        Boolean(a && b && a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5);
      const footer = rectOf('.timeline-dock');
      const topChildren = Array.from(document.querySelectorAll<HTMLElement>('.timeline-top > *'))
        .filter((element) => getComputedStyle(element).display !== 'none')
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return { cls: element.className, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
        });
      const overlaps: string[] = [];
      for (let i = 0; i < topChildren.length; i += 1) {
        for (let j = i + 1; j < topChildren.length; j += 1) {
          const a = topChildren[i];
          const b = topChildren[j];
          if (a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5) {
            overlaps.push(`${a.cls}<->${b.cls}`);
          }
        }
      }
      const prev = rectOf('[data-testid="prev-event"]');
      const next = rectOf('[data-testid="next-event"]');
      const dateReadout = rectOf('.date-readout');
      const nav = rectOf('.timeline-event-nav');
      const controls = rectOf('.timeline-controls');
      const scrubber = rectOf('.scrubber-row');
      const presets = rectOf('.preset-row');
      const footerElement = document.querySelector<HTMLElement>('.timeline-dock');
      return {
        footer,
        overlaps,
        topInsideFooter:
          footer !== null && topChildren.every((item) => item.left >= footer.left - 1 && item.right <= footer.right + 1),
        controlsInsideFooter: Boolean(footer && controls && controls.left >= footer.left - 1 && controls.right <= footer.right + 1),
        navInsideFooter: Boolean(footer && nav && nav.left >= footer.left - 1 && nav.right <= footer.right + 1),
        dateReadoutVsNav: overlap(dateReadout, nav),
        navVsControls: overlap(nav, controls),
        dateReadoutVsControls: overlap(dateReadout, controls),
        prevNextSameRow: Boolean(prev && next && Math.abs(prev.top - next.top) < 1 && next.left >= prev.right + 4),
        prevHeight: prev?.height ?? 0,
        nextHeight: next?.height ?? 0,
        topBottom: Math.max(...topChildren.map((item) => item.bottom)),
        scrubberTop: scrubber?.top ?? 0,
        scrubberBottom: scrubber?.bottom ?? 0,
        presetsTop: presets?.top ?? 0,
        footerOverflow: footerElement ? footerElement.scrollWidth - footerElement.clientWidth : 1,
        shortcutsHidden: getComputedStyle(document.querySelector('.shortcut-hints') as Element).display === 'none',
        edges: Array.from(document.querySelectorAll('.scrubber-edge')).map((element) => ({
          text: element.textContent?.trim() ?? '',
          rect: element.getBoundingClientRect().toJSON() as DOMRect,
        })),
      };
    });
    expect(compact.overlaps).toEqual([]);
    expect(compact.topInsideFooter).toBe(true);
    expect(compact.controlsInsideFooter).toBe(true);
    expect(compact.navInsideFooter).toBe(true);
    expect(compact.dateReadoutVsNav).toBe(false);
    expect(compact.navVsControls).toBe(false);
    expect(compact.dateReadoutVsControls).toBe(false);
    expect(compact.prevNextSameRow).toBe(true);
    expect(Math.abs(compact.prevHeight - 30)).toBeLessThan(1);
    expect(Math.abs(compact.nextHeight - 30)).toBeLessThan(1);
    expect(compact.topBottom).toBeLessThanOrEqual(compact.scrubberTop + 1);
    expect(compact.scrubberBottom).toBeLessThanOrEqual(compact.presetsTop + 1);
    expect(compact.footerOverflow).toBeLessThanOrEqual(1);
    expect(compact.edges.map((edge) => edge.text)).toEqual(['1600', '2025']);
    for (const edge of compact.edges) {
      expect(edge.rect.left).toBeGreaterThanOrEqual((compact.footer?.left ?? 0) - 1);
      expect(edge.rect.right).toBeLessThanOrEqual((compact.footer?.right ?? 0) + 1);
    }
    expect(compact.shortcutsHidden).toBe(true);
    const [restoreWidth, restoreHeight] = originalSize;
    await context.electronApp.evaluate(
      ({ BrowserWindow }, size) => {
        BrowserWindow.getAllWindows()[0]?.setSize(size.width, size.height);
      },
      { width: restoreWidth, height: restoreHeight },
    );
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBeGreaterThan(1300);
    await page.waitForTimeout(300);

    // Click the scrubber by pointer: it seeks, never focuses, leaves no
    // selection/outline, then arrows/Shift+arrows/Space work immediately.
    const ratio1776 = dateToDayIndex('1776-01-01') / MAX_DAY_INDEX;
    await clickTimelineSliderRatio(page, ratio1776);
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1776-01-01');
    expect(await activeIsBody()).toBe(true);
    expect(await slider.evaluate((element) => document.activeElement === element)).toBe(false);
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? '')).toBe('');
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1777-01-01');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1776-01-01');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(page.locator('[data-testid="play-toggle"]')).toHaveAttribute('aria-pressed', 'false');

    await page.locator('[data-testid="preset-1776"]').click();
    await clickTimelineSliderRatio(page, ratio1776);
    await page.keyboard.press('Shift+ArrowRight');
    await expect(root).toHaveAttribute('data-last-focused-event', 'common-sense');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Common Sense is published');
    const state = await readTimelineState(page);
    expect(state.anchorDate).toBe('1776-01-10');
    expect(state.playbackMode).toBe('userPaused');

    // Even a programmatically focused range cannot consume arrows natively;
    // the capture router steps the atlas year, ignores ArrowUp and toggles play.
    await slider.focus();
    expect(await slider.evaluate((element) => document.activeElement === element)).toBe(true);
    const focusedBefore = await readTimelineState(page);
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(120);
    const afterArrowUp = await readTimelineState(page);
    expect(afterArrowUp.anchorDate).toBe(focusedBefore.anchorDate);
    expect(afterArrowUp.sliderValue).toBe(focusedBefore.sliderValue);
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1777-01-10');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

    // A deliberately focused timeline button still routes Space/ArrowRight
    // globally exactly once instead of natively re-activating the button.
    await page.locator('[data-testid="preset-1776"]').click();
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1776-01-01');
    const lastFocusedBeforeButtonShortcut = await root.getAttribute('data-last-focused-event');
    expect(lastFocusedBeforeButtonShortcut).toBe('common-sense');
    await page.locator('[data-testid="prev-event"]').focus();
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-last-focused-event', lastFocusedBeforeButtonShortcut ?? '');
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await readTimelineState(page)).anchorDate.slice(0, 4)).toBe('1777');
    expect(await activeIsBody(), 'button was expected to be focused before the keyboard test').toBe(false);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // Pointer-clicking every timeline button family releases focus immediately.
    const clickAndExpectBlur = async (testId: string) => {
      await page.locator(`[data-testid="${testId}"]`).click();
      expect(await activeIsBody(), `${testId} pointer click`).toBe(true);
    };
    await clickAndExpectBlur('speed-4');
    await clickAndExpectBlur('granularity-month');
    await clickAndExpectBlur('granularity-year');
    await clickAndExpectBlur('event-focus-toggle');
    await expect(focusToggle).toHaveAttribute('aria-pressed', 'true');
    await clickAndExpectBlur('event-focus-toggle');
    await expect(focusToggle).toHaveAttribute('aria-pressed', 'false');
    await clickAndExpectBlur('speed-1');
    await expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('timeline v11 pointer drag syncs year/month/day windows without map drag; buttons blur and search input stays isolated', async () => {
  test.setTimeout(120_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const focusToggle = page.locator('[data-testid="event-focus-toggle"]');
    if ((await focusToggle.getAttribute('aria-pressed')) === 'true') await focusToggle.click();
    await page.locator('[data-testid="preset-1776"]').click();
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1776-01-01');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle');
    const activeIsBody = async () =>
      page.evaluate(() => document.activeElement === document.body || document.activeElement === document.documentElement);
    const activeIsTimelineControl = async () =>
      page.evaluate(() => Boolean((document.activeElement as HTMLElement | null)?.closest('.timeline-dock')));
    expect(await activeIsBody()).toBe(true);
    const outsideCenter = await stage.getAttribute('data-map-center');

    // Year granularity: drag to mid-1900 so one-pixel quantization cannot
    // change the resulting natural year; the window and slider must match.
    await dragTimelineSliderRatio(
      page,
      dateToDayIndex('1776-01-01') / MAX_DAY_INDEX,
      dateToDayIndex('1900-07-01') / MAX_DAY_INDEX,
      12,
    );
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('1900-01-01');
    let state = await readTimelineState(page);
    expect(state.window).toBe('当前窗口：1900-01-01 至 1900-12-31');
    expect(state.hint).toBe('年粒度 · 自然年视窗');
    expect(state.sliderValue).toBe(dateToDayIndex(state.anchorDate));
    expect(await activeIsBody()).toBe(true);
    expect(await page.locator('[data-testid="timeline-slider"]').evaluate((element) => document.activeElement === element)).toBe(false);
    expect(await stage.getAttribute('data-map-center')).toBe(outsideCenter);
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? '')).toBe('');

    // Month granularity snaps to a natural month start and shows that month's
    // real end date in the surviving event-stream window line.
    await page.locator('[data-testid="granularity-month"]').click();
    expect(await activeIsBody()).toBe(true);
    await dragTimelineSliderRatio(
      page,
      dateToDayIndex('1900-01-01') / MAX_DAY_INDEX,
      dateToDayIndex('1903-06-01') / MAX_DAY_INDEX,
      12,
    );
    state = await readTimelineState(page);
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).not.toBe('1900-01-01');
    state = await readTimelineState(page);
    expect(state.anchorDate).toMatch(/^190\d-(0[1-9]|1[0-2])-01$/);
    const [monthYear, monthNumber] = state.anchorDate.split('-').map(Number);
    const monthEnd = new Date(Date.UTC(monthYear, monthNumber, 0)).getUTCDate();
    const monthString = String(monthNumber).padStart(2, '0');
    expect(state.window).toBe(
      `当前窗口：${monthYear}-${monthString}-01 至 ${monthYear}-${monthString}-${String(monthEnd).padStart(2, '0')}`,
    );
    expect(state.hint).toBe('月粒度 · 自然月视窗');
    expect(state.sliderValue).toBe(dateToDayIndex(state.anchorDate));
    expect(await activeIsBody()).toBe(true);
    expect(await stage.getAttribute('data-map-center')).toBe(outsideCenter);

    // Day granularity keeps the exact pointer-selected day, a single-day
    // window and the same slider value; no map drag or stuck WASD happened.
    await page.locator('[data-testid="granularity-day"]').click();
    expect(await activeIsBody()).toBe(true);
    const beforeDayDrag = (await readTimelineState(page)).anchorDate;
    await dragTimelineSliderRatio(
      page,
      dateToDayIndex('1903-06-01') / MAX_DAY_INDEX,
      dateToDayIndex('1903-06-15') / MAX_DAY_INDEX,
      8,
    );
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).not.toBe(beforeDayDrag);
    state = await readTimelineState(page);
    expect(state.anchorDate).toMatch(/^190\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
    expect(state.window).toBe(`当前窗口：${state.anchorDate} 至 ${state.anchorDate}`);
    expect(state.hint).toBe('日粒度 · 单日视窗');
    expect(state.sliderValue).toBe(dateToDayIndex(state.anchorDate));
    expect(await activeIsBody()).toBe(true);
    expect(await stage.getAttribute('data-map-center')).toBe(outsideCenter);
    await expect(stage).toHaveAttribute('data-wasd-pressed', '');
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? '')).toBe('');

    // Dragging did not leave WASD stuck or break map panning afterwards.
    await page.keyboard.down('w');
    await expect(stage).toHaveAttribute('data-wasd-pressed', 'KeyW');
    await page.waitForTimeout(180);
    await page.keyboard.up('w');
    await expect.poll(async () => stage.getAttribute('data-wasd-pressed')).toBe('');
    await expect(stage).toHaveAttribute('data-wasd-loop', 'idle');
    await expect.poll(async () => stage.getAttribute('data-map-center')).not.toBe(outsideCenter);

    // Pointer-clicked next-event blurs; Space afterwards only plays/pauses
    // and must not navigate again to another event.
    await page.locator('[data-testid="preset-1776"]').click();
    await page.locator('[data-testid="next-event"]').click();
    // Opening the detail panel intentionally focuses its close button; what
    // matters is that the timeline button did not keep focus and shortcuts work.
    expect(await activeIsTimelineControl(), 'next-event pointer click').toBe(false);
    await expect(root).toHaveAttribute('data-last-focused-event', 'common-sense');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await page.waitForTimeout(220);
    await expect(root).toHaveAttribute('data-last-focused-event', 'common-sense');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-last-focused-event', 'common-sense');

    // Pointer-clicked play button blurs; Space toggles exactly once.
    await page.locator('[data-testid="preset-1776"]').click();
    await page.locator('[data-testid="play-toggle"]').click();
    expect(await activeIsBody(), 'play-toggle pointer click').toBe(true);
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(page.locator('[data-testid="play-toggle"]')).toHaveAttribute('aria-pressed', 'false');

    // Pointer-clicked previous-event blurs; keyboard afterwards is global.
    await page.locator('[data-testid="prev-event"]').click();
    expect(await activeIsTimelineControl(), 'prev-event pointer click').toBe(false);
    const previousFocused = await root.getAttribute('data-last-focused-event');
    expect(previousFocused).toBeTruthy();
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await page.waitForTimeout(180);
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-last-focused-event', previousFocused ?? '');

    // Text/search input remains fully isolated: wasd, spaces and arrow keys
    // edit text without moving the map, anchor, window or playback.
    await page.locator('[data-testid="preset-1776"]').click();
    const search = page.locator('[data-testid="search-input"]');
    const inputBefore = await readTimelineState(page);
    const mapBefore = await stage.getAttribute('data-map-center');
    await search.fill('');
    await search.click();
    await page.keyboard.type('wasd');
    await page.keyboard.press('Space');
    await page.keyboard.type('ok');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowLeft');
    expect(await search.inputValue()).toBe('wasd ok');
    const inputAfter = await readTimelineState(page);
    expect(inputAfter.anchorDate).toBe(inputBefore.anchorDate);
    expect(inputAfter.anchorPosition).toBe(inputBefore.anchorPosition);
    expect(inputAfter.window).toBe(inputBefore.window);
    expect(inputAfter.playbackMode).toBe(inputBefore.playbackMode);
    expect(await stage.getAttribute('data-map-center')).toBe(mapBefore);
    await expect(stage).toHaveAttribute('data-wasd-pressed', '');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('auto-focus consumes continuous anchor dates inside a natural year without bulk-triggering its window', async () => {
  test.setTimeout(60_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const playToggle = page.locator('[data-testid="play-toggle"]');
    await page.locator('[data-testid="preset-1776"]').click();
    await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText('当前窗口：1776-01-01 至 1776-12-31');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(5);
    await expect(root).toHaveAttribute('data-handled-event-count', '0');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 3_000 });
    await expect(root).toHaveAttribute('data-last-focused-event', 'common-sense');
    await expect(root).toHaveAttribute('data-handled-event-count', '1');
    await expect(root).toHaveAttribute('data-auto-focus-group-ids', 'common-sense');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Common Sense is published');
    let state = await readTimelineState(page);
    expect(state.anchorDate).toBe('1776-01-10');
    expect(state.window).toBe('当前窗口：1776-01-01 至 1776-12-31');
    expect(state.granularity).toBe('year');
    expect(state.speedUnit).toBe('年/秒');
    expect(state.playbackMode).toBe('autoFocusPaused');

    // Auto-resume continues from Jan 10; the next chronological hit (Mar 9)
    // starts so soon that the brief idle gap is intentionally not polled.
    await page.waitForFunction(
      () => {
        const element = document.querySelector('[data-testid="app-root"]');
        return (
          element?.getAttribute('data-last-focused-event') === 'adam-smith-wealth-of-nations' &&
          element?.getAttribute('data-auto-focus-phase') !== 'idle'
        );
      },
      null,
      { timeout: 5_000, polling: 'raf' },
    );
    await expect(root).toHaveAttribute('data-handled-event-count', '2');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('The Wealth of Nations published');
    state = await readTimelineState(page);
    expect(state.anchorDate).toBe('1776-03-09');
    expect(state.window).toBe('当前窗口：1776-01-01 至 1776-12-31');
    expect(state.granularity).toBe('year');
    expect(state.speedUnit).toBe('年/秒');

    // Lock the second emphasis; natural window and granularity survive.
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-handled-event-count', '2');
    await page.waitForTimeout(900);
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    expect((await readTimelineState(page)).anchorDate).toBe('1776-03-09');
    expect((await readTimelineState(page)).window).toBe('当前窗口：1776-01-01 至 1776-12-31');

    // Next event: chronological after the anchor, focuses/flashes and stays paused.
    await page.locator('[data-testid="next-event"]').click();
    await expect(root).toHaveAttribute('data-last-focused-event', 'declaration-independence');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('United States Declaration of Independence adopted');
    state = await readTimelineState(page);
    expect(state.anchorDate).toBe('1776-07-04');
    expect(state.window).toBe('当前窗口：1776-01-01 至 1776-12-31');
    expect(state.playbackMode).toBe('userPaused');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-testid="key-place-philadelphia"]')).toHaveClass(/is-focus-flash/, { timeout: 1_000 });
    await page.waitForTimeout(1_000);
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    expect((await readTimelineState(page)).anchorDate).toBe('1776-07-04');

    // Previous event from July 4 returns to March 9 (not the already-handled Jan10).
    await page.locator('[data-testid="prev-event"]').click();
    await expect(root).toHaveAttribute('data-last-focused-event', 'adam-smith-wealth-of-nations');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('The Wealth of Nations published');
    expect((await readTimelineState(page)).anchorDate).toBe('1776-03-09');
    expect((await readTimelineState(page)).playbackMode).toBe('userPaused');

    // Shift+ArrowRight/Left use the same navigation without conflicting with Arrow year stepping.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Shift+ArrowRight');
    await expect(root).toHaveAttribute('data-last-focused-event', 'declaration-independence');
    expect((await readTimelineState(page)).anchorDate).toBe('1776-07-04');
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(root).toHaveAttribute('data-last-focused-event', 'adam-smith-wealth-of-nations');
    expect((await readTimelineState(page)).anchorDate).toBe('1776-03-09');
    expect((await readTimelineState(page)).playbackMode).toBe('userPaused');
    expect((await readTimelineState(page)).granularity).toBe('year');

    // Editable inputs own Shift+Arrow: the timeline anchor must not move.
    const search = page.locator('[data-testid="search-input"]');
    await search.focus();
    await page.keyboard.press('Shift+ArrowRight');
    await page.waitForTimeout(220);
    expect((await readTimelineState(page)).anchorDate).toBe('1776-03-09');
    expect((await readTimelineState(page)).playbackMode).toBe('userPaused');
    await search.fill('');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

    // Boundary hints: disabled button + explanatory title at both range ends.
    await page.locator('[data-testid="preset-1600"]').click();
    await expect(page.locator('[data-testid="prev-event"]')).toBeDisabled();
    expect(await page.locator('[data-testid="prev-event"]').getAttribute('title')).toBe('没有上一事件（Shift+←）');
    await expect(page.locator('[data-testid="next-event"]')).toBeEnabled();
    await page.locator('[data-testid="granularity-day"]').click();
    await seekTimelineToDate(page, '2025-12-31');
    await expect.poll(async () => (await readTimelineState(page)).anchorDate).toBe('2025-12-31');
    await expect(page.locator('[data-testid="next-event"]')).toBeDisabled();
    expect(await page.locator('[data-testid="next-event"]').getAttribute('title')).toBe('没有下一事件（Shift+→）');
    await expect(page.locator('[data-testid="prev-event"]')).toBeEnabled();
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('event cards, details, search and stream groups use era-appropriate historical affiliations', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const chipOf = async (selector: string) =>
      (await page.locator(`${selector} [data-testid="country-chip"]`).first().textContent())?.replace(/\s+/g, ' ').trim() ?? '';
    await expect(page.locator('[data-testid="stream-item"]').first()).toContainText('Death of John Dryden');
    expect(await chipOf('[data-testid="stream-item"]')).toContain('英格兰王国');
    expect(await chipOf('[data-testid="stream-item"]')).not.toContain('英国');
    await expect(page.locator('[data-testid="stream-total"]')).toHaveAttribute('aria-label', '当前窗口共 1 条事件');
    const readCountryOptions = async () => {
      const trigger = page.locator('[data-testid="stream-filter-country"]');
      await trigger.click();
      const read = async (value: string) =>
        (await page.locator(`[data-testid="stream-filter-country-option-${value}"]`).textContent())?.trim();
      const result = { us: await read('US'), uk: await read('UK'), other: await read('OTHER') };
      await page.keyboard.press('Escape');
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      return result;
    };
    const optionsBefore = await readCountryOptions();
    expect(optionsBefore.us).toBe('美国 / 英属北美');
    expect(optionsBefore.uk).toBe('英国 / 英属');
    expect(optionsBefore.other).toBe('其他');

    await page.locator('[data-testid="preset-1630"]').click();
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    const bostonCard = page.locator('[data-testid="stream-item"][data-event-id="boston-founded"]');
    await expect(bostonCard).toContainText('Boston is founded');
    const bostonCardChip = await chipOf('[data-testid="stream-item"][data-event-id="boston-founded"]');
    expect(bostonCardChip).toBe('英属北美BNA');
    expect(bostonCardChip).not.toContain('美国');
    expect(bostonCardChip).not.toContain('US');
    // Filter identities and their labels stay stable across the 1700 → 1630
    // jump; only event/dossier chips change historical names with the era.
    const optionsAfter = await readCountryOptions();
    expect(optionsAfter).toEqual(optionsBefore);
    await bostonCard.click();
    await expect(page.locator('[data-testid="event-detail"]')).toBeVisible();
    expect(await chipOf('[data-testid="event-detail"]')).toBe('英属北美BNA');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    const search = page.locator('[data-testid="search-input"]');
    await search.fill('Boston is founded');
    await expect(page.locator('[data-testid="search-result-event-boston-founded"] .search-option-sub')).toContainText('英属北美');
    await expect(page.locator('[data-testid="search-result-event-boston-founded"] .search-option-sub')).toContainText('British North America');
    await expect(page.locator('[data-testid="search-result-event-boston-founded"] .search-option-sub')).not.toContainText('美国 US');

    const eraCases = [
      { query: 'Stamp Act 1765', id: 'stamp-act-1765', title: 'Stamp Act 1765 receives royal assent', affiliation: '英帝国跨大西洋', code: 'ATL' },
      { query: 'Acts of Union 1707', id: 'acts-of-union-1707', title: 'Acts of Union 1707', affiliation: '大不列颠王国', code: 'GB' },
      { query: 'Acts of Union 1800', id: 'union-with-ireland', title: 'Acts of Union 1800 take effect', affiliation: '联合王国', code: 'UK' },
      { query: 'Good Friday Agreement', id: 'good-friday-agreement', title: 'Good Friday Agreement', affiliation: '北爱尔兰（联合王国）', code: 'UK·NI' },
    ];
    for (const era of eraCases) {
      await search.fill(era.query);
      await page.locator(`[data-testid="search-result-event-${era.id}"]`).click();
      await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText(era.title);
      const chip = await chipOf('[data-testid="event-detail"]');
      expect(chip, era.id).toContain(era.affiliation);
      expect(chip, era.id).toContain(era.code);
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    }
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('an empty historical snapshot uses a quiet legend note instead of a map overlay', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const files = dataPayload();
    (files['territories.geojson'] as { type: string; features: unknown[] }).features = [];
    let emptySnapshotIpcWired = false;
    for (let attempt = 0; attempt < 6 && !emptySnapshotIpcWired; attempt += 1) {
      try {
        await context.electronApp.evaluate(({ ipcMain }, payload) => {
          ipcMain.removeHandler('history-atlas:read-data');
          ipcMain.handle('history-atlas:read-data', (_event, fileName: unknown) => {
            if (typeof fileName !== 'string' || !Object.prototype.hasOwnProperty.call(payload, fileName)) {
              throw new Error('Unsupported data file');
            }
            return (payload as Record<string, unknown>)[fileName];
          });
        }, files);
        emptySnapshotIpcWired = true;
      } catch (error) {
        if (attempt >= 5) throw error;
        await page.waitForTimeout(500);
      }
    }
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAtlasReady(context);
    await expect(page.locator('[data-testid="territory-empty-notice"]')).toHaveCount(0);
    await setKeyDockExpanded(page, true);
    const emptyNote = page.locator('[data-testid="legend"] [data-testid="territory-empty-note"]');
    await expect(emptyNote).toBeVisible();
    await expect(emptyNote).toContainText('当前年份暂无历史疆域快照');
    await expect(emptyNote).toContainText('陆地与可选现代参考边界');
    await expect(page.locator('[data-testid="map-stage"]')).toHaveAttribute('data-active-territory-count', '0');
    await expect(page.locator('[data-testid="map-stage"]')).toHaveAttribute('data-map-layer-territories', 'on');
    await expect(page.locator('[data-testid^="key-place-"]')).toHaveCount(11);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
