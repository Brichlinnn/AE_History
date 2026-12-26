import { expect, test } from '@playwright/test';
import {
  closeAtlas,
  currentWindowText,
  launchAtlas,
  readMainLog,
  waitForLog,
} from './atlasApp';

test('boots offline with the 1700 window, full bundled data, 16 key places and no network dependency', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    await expect(page).toHaveTitle('英美历史地图');
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1700-01-01 至 1700-12-31',
    );
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('Death of John Dryden');
    await expect(page.locator('[data-testid^="key-place-"]')).toHaveCount(16);
    await expect(page.locator('[data-testid^="event-marker-"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="seed-notice"]')).toContainText('含演示数据，来源待核');
    await expect(page.locator('[data-testid="legend"]')).toContainText('Natural Earth');
    await expect(page.locator('.runtime-badge')).toContainText('离线运行');
    await expect(page.locator('[data-testid="legend-toggle"]')).toHaveAttribute('aria-expanded', 'true');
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
      events: 373,
      places: 137,
      keyPlaces: 16,
      countries: 177,
      territories: 0,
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
    expect(markerBounds.markers).toHaveLength(16);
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
    expect(log).toContain('"events":373');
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

test('plays, pauses and freezes the window; changes speed/granularity; steps years and seeks to range ends', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    // This test exercises uninterrupted play/seek controls; event-focus has its own tests.
    await page.locator('[data-testid="event-focus-toggle"]').click();
    await expect(page.locator('[data-testid="event-focus-toggle"]')).toHaveAttribute('aria-pressed', 'false');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const initialWindow = await currentWindowText(page);
    await page.keyboard.press('Space');
    await expect(page.locator('[data-testid="play-toggle"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="playback-state"]')).toContainText('时间流动中');
    await expect.poll(() => currentWindowText(page), { timeout: 4_000 }).not.toBe(initialWindow);
    await page.keyboard.press('Space');
    await expect(page.locator('[data-testid="play-toggle"]')).toHaveAttribute('aria-pressed', 'false');
    const frozenWindow = await currentWindowText(page);
    await page.waitForTimeout(550);
    expect(await currentWindowText(page)).toBe(frozenWindow);

    // 4x must advance noticeably farther than 0.25x over the same wall-clock interval.
    await page.locator('[data-testid="preset-1600"]').click();
    await page.locator('[data-testid="speed-0.25"]').click();
    await expect(page.locator('[data-testid="speed-0.25"]')).toHaveAttribute('aria-pressed', 'true');
    const slowStart = Number(await page.locator('[data-testid="timeline-slider"]').inputValue());
    await page.keyboard.press('Space');
    await page.waitForTimeout(650);
    await page.keyboard.press('Space');
    const slowDelta = Number(await page.locator('[data-testid="timeline-slider"]').inputValue()) - slowStart;

    await page.locator('[data-testid="preset-1600"]').click();
    await page.locator('[data-testid="speed-4"]').click();
    await expect(page.locator('[data-testid="speed-4"]')).toHaveAttribute('aria-pressed', 'true');
    const fastStart = Number(await page.locator('[data-testid="timeline-slider"]').inputValue());
    await page.keyboard.press('Space');
    await page.waitForTimeout(650);
    await page.keyboard.press('Space');
    const fastDelta = Number(await page.locator('[data-testid="timeline-slider"]').inputValue()) - fastStart;
    expect(slowDelta).toBeGreaterThan(10);
    expect(fastDelta).toBeGreaterThan(slowDelta * 4);

    await page.locator('[data-testid="speed-1"]').click();
    await expect(page.locator('[data-testid="speed-1"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-testid="preset-1776"]').click();
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1776-01-01 至 1776-12-30',
    );
    await expect(page.locator('[data-testid="preset-1776"]')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('[data-testid="granularity-month"]').click();
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1776-01-01 至 1776-01-30',
    );
    await page.locator('[data-testid="granularity-day"]').click();
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1776-01-01 至 1776-01-01',
    );
    await expect(page.locator('[data-testid="stream-empty"]')).toBeVisible();
    await page.locator('[data-testid="granularity-year"]').click();
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1776-01-01 至 1776-12-30',
    );

    await page.locator('body').click({ position: { x: 600, y: 80 } });
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1777-01-01 至 1777-12-31',
    );
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1776-01-01 至 1776-12-30',
    );
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1775-01-01 至 1775-12-31',
    );
    await expect(page.locator('[data-testid="play-toggle"]')).toHaveAttribute('aria-pressed', 'false');

    // Native range keyboard controls exercise both ends of 1600-01-01..2025-12-31.
    await page.locator('[data-testid="timeline-slider"]').focus();
    await page.keyboard.press('End');
    await expect(page.locator('[data-testid="current-year"]')).toHaveText('2025');
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：2025-12-31 至 2025-12-31',
    );
    await page.keyboard.press('Home');
    await expect(page.locator('[data-testid="current-year"]')).toHaveText('1600');
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1600-01-01 至 1600-12-30',
    );

    await page.locator('[data-testid="preset-2025"]').click();
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：2025-01-01 至 2025-12-31',
    );
    await expect(page.locator('[data-testid="stream-item"]').first()).toBeVisible();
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
    expect(await page.locator('[data-testid^="event-marker-"]').count()).toBe(5);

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
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1773-12-16 至 1774-12-15',
    );
    await expect(page.locator('[data-testid="play-toggle"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-testid="current-window"]').first()).not.toContainText('1774-12-16');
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
    await expect(allItems).toHaveCount(0);
    await expect(page.locator('[data-testid="place-empty"]')).toBeVisible();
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
    expect(bostonDates).toEqual(['1773-12-16', '1774-06-01']);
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
    await page.locator('[data-testid="event-marker-boston-tea-party"]').click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Boston Tea Party');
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
    await expect(dialog).toContainText('关于这座地图');
    await expect(dialog).toContainText('373');
    await expect(dialog).toContainText('137');
    await expect(dialog).toContainText('Natural Earth');
    await expect(dialog).toContainText('含演示数据');
    await expect(dialog).toContainText(context.userDataDir);
    await expect(dialog).toContainText('logs\\main.log');
    await expect(dialog).toContainText('Space');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="about-dialog"]')).toHaveCount(0);

    // Legend lives in the left panel, collapses/expands, and still contains all legend facts when open.
    const legendToggle = page.locator('[data-testid="legend-toggle"]');
    await expect(page.locator('[data-testid="legend"]')).toContainText('当前窗口有事件');
    await expect(page.locator('.legend-body')).toHaveCount(1);
    await legendToggle.click();
    await expect(legendToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.legend-body')).toHaveCount(0);
    await legendToggle.click();
    await expect(page.locator('[data-testid="legend"]')).toContainText('Natural Earth');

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

test('keeps the default event marker clickable, repairs sparse presets, and filters the event stream', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    // B-01: the only event dot on the 1700 first screen must not be hidden behind Cambridge.
    const marker = page.locator('[data-testid="event-marker-john-dryden-death"]');
    await expect(marker).toBeVisible();
    await marker.click({ timeout: 3_000 });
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

    // B-03: a year suggestion from the day-granularity empty state escapes the 1-day window.
    await page.locator('[data-testid="granularity-day"]').click();
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1700-01-01 至 1700-01-01',
    );
    await expect(page.locator('[data-testid="stream-empty"]')).toBeVisible();
    await page.locator('[data-testid="stream-empty"] .empty-year-button', { hasText: '1776' }).click();
    await expect(page.locator('[data-testid="granularity-year"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1776-01-01 至 1776-12-30',
    );
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(5);

    // B-03: the 1600 preset lands on its first dated event instead of an empty leap-year window.
    await page.locator('[data-testid="granularity-day"]').click();
    await page.locator('[data-testid="preset-1600"]').click();
    await expect(page.locator('[data-testid="granularity-year"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1600-12-31 至 1601-12-30',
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
    await country.selectOption('UK');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('The Wealth of Nations');
    await country.selectOption('US');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(4);
    await category.selectOption('war');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(2);
    await importance.selectOption('5');
    await expect(page.locator('[data-testid="stream-filter-empty"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(0);
    await page.locator('[data-testid="stream-filter-clear-empty"]').click();
    await expect(country).toHaveValue('ALL');
    await expect(category).toHaveValue('ALL');
    await expect(importance).toHaveValue('ALL');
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
        return lon > -130 && lon < -60 && lat > 24 && lat < 51;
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

test('offers at least one clickable event for every preset year, even from day granularity', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    for (const year of [1600, 1707, 1776, 1801, 1815, 1861, 1865, 1914, 1939, 1945, 1963, 2001, 2025]) {
      await page.locator('[data-testid="granularity-day"]').click();
      await page.locator(`[data-testid="preset-${year}"]`).click();
      await expect(page.locator('[data-testid="granularity-year"]')).toHaveAttribute('aria-pressed', 'true');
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

test('event focus pauses on the next event, zooms to its city, flashes the key place twice, and can be disabled', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const stage = page.locator('[data-testid="map-stage"]');
    const toggle = page.locator('[data-testid="event-focus-toggle"]');
    const playToggle = page.locator('[data-testid="play-toggle"]');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    const initialZoom = Number(await stage.getAttribute('data-map-zoom'));
    expect(initialZoom).toBeLessThan(3);

    // 1x playback from 1700 reaches the 1700-05-12 event after about 0.36 s.
    await page.keyboard.press('Space');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false', { timeout: 5_000 });
    await expect(page.locator('[data-testid="event-detail"]')).toBeVisible();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Death of John Dryden');
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1700-05-12 至 1701-05-11',
    );
    await expect(page.locator('[data-testid="playback-state"]')).toContainText('已暂停 · 窗口冻结');

    const london = page.locator('[data-testid="key-place-london"]');
    await expect(london).toHaveClass(/is-focus-flash/);
    const flash = await london.locator('.key-place-dot').evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        name: style.animationName,
        iterations: style.animationIterationCount,
        duration: style.animationDuration,
      };
    });
    expect(flash).toEqual({ name: 'event-focus-dot-flash', iterations: '2', duration: '0.42s' });
    await expect(stage).toHaveAttribute('data-last-focus-target', 'key-place');
    await expect(stage).toHaveAttribute('data-last-focus-event', 'john-dryden-death');
    await expect(stage).toHaveAttribute('data-last-focus-flash-ms', '420');
    await expect(stage).toHaveAttribute('data-last-focus-flash-cycles', '2');
    await expect(stage).toHaveAttribute('data-last-focus-pan-ms', '900');
    await expect.poll(() => stage.getAttribute('data-map-center'), { timeout: 5_000 }).toBe('-0.1278,51.5074');
    await expect(stage).toHaveAttribute('data-map-zoom', '7.000');
    expect(Number(await stage.getAttribute('data-map-zoom'))).toBeGreaterThan(initialZoom);
    await expect(london).not.toHaveClass(/is-focus-flash/, { timeout: 3_000 });

    // Resuming does not immediately re-trigger the event we are already sitting on.
    const pausedWindow = await currentWindowText(page);
    await page.locator('[data-testid="play-toggle"]').click();
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(150);
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-testid="play-toggle"]').click();
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    expect(await currentWindowText(page)).not.toBe(pausedWindow);
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Death of John Dryden');
    await expect(stage).toHaveAttribute('data-last-focus-event', 'john-dryden-death');

    // Turning the switch off disables the automatic pause/zoom/flash on later events.
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    await page.locator('[data-testid="speed-4"]').click();
    await page.locator('[data-testid="map-reset-view"]').click();
    await expect
      .poll(async () => Number(await stage.getAttribute('data-map-zoom')), { timeout: 4_000 })
      .toBeLessThan(3);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(() => currentWindowText(page), { timeout: 5_000 })
      .toMatch(/当前窗口：170[2-9]-/);
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    await expect(stage).toHaveAttribute('data-last-focus-event', 'john-dryden-death');
    await expect(page.locator('[data-testid="key-place-london"]')).not.toHaveClass(/is-focus-flash/);
    await expect
      .poll(async () => Number(await stage.getAttribute('data-map-zoom')), { timeout: 3_000 })
      .toBeLessThan(3);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('event focus timing follows playback speed and non-key places emphasise their event marker', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const stage = page.locator('[data-testid="map-stage"]');
    const playToggle = page.locator('[data-testid="play-toggle"]');

    // 4x: 225 ms camera pan, 105 ms per flash cycle; two cycles still.
    await page.locator('[data-testid="speed-4"]').click();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false', { timeout: 3_000 });
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Death of John Dryden');
    await expect(stage).toHaveAttribute('data-last-focus-pan-ms', '225');
    await expect(stage).toHaveAttribute('data-last-focus-flash-ms', '105');
    await expect(stage).toHaveAttribute('data-last-focus-flash-cycles', '2');
    await expect(stage).toHaveAttribute('data-last-focus-target', 'key-place');
    await expect.poll(() => stage.getAttribute('data-map-center'), { timeout: 5_000 }).toBe('-0.1278,51.5074');
    await expect(stage).toHaveAttribute('data-map-zoom', '7.000');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // 0.25x: 3600 ms pan and 1680 ms per flash cycle (3.36 s for both cycles).
    await page.locator('[data-testid="preset-1939"]').click();
    await page.locator('[data-testid="speed-0.25"]').click();
    await expect(page.locator('[data-testid="current-window"]').first()).toHaveText(
      '当前窗口：1939-01-01 至 1939-12-31',
    );
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Space');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(350);
    await expect(playToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(playToggle).toHaveAttribute('aria-pressed', 'false', { timeout: 5_000 });
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText(
      'United Kingdom declaration of war on Germany (1939)',
    );
    await expect(stage).toHaveAttribute('data-last-focus-pan-ms', '3600');
    await expect(stage).toHaveAttribute('data-last-focus-flash-ms', '1680');
    await expect(stage).toHaveAttribute('data-last-focus-flash-cycles', '2');
    await expect(stage).toHaveAttribute('data-last-focus-event', 'uk-declares-war-1939');
    const slowFlash = await page.locator('[data-testid="key-place-london"] .key-place-dot').evaluate((element) => {
      const style = getComputedStyle(element);
      return { iterations: style.animationIterationCount, duration: style.animationDuration };
    });
    expect(slowFlash).toEqual({ iterations: '2', duration: '1.68s' });
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    // Stratford-upon-Avon is not a key place: fall back to flashing the event marker.
    await page.locator('[data-testid="speed-1"]').click();
    const search = page.locator('[data-testid="search-input"]');
    await search.fill('Shakespeare');
    await page.locator('[data-testid="search-result-event-shakespeare-death"]').click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Death of William Shakespeare');
    const fallbackMarker = page.locator('[data-testid="event-marker-shakespeare-death"]');
    await expect(fallbackMarker).toHaveClass(/is-focus-flash/);
    const fallbackFlash = await fallbackMarker.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        name: style.animationName,
        iterations: style.animationIterationCount,
        duration: style.animationDuration,
      };
    });
    expect(fallbackFlash).toEqual({ name: 'event-focus-marker-flash', iterations: '2', duration: '0.42s' });
    await expect(stage).toHaveAttribute('data-last-focus-target', 'event-marker');
    await expect(stage).toHaveAttribute('data-last-focus-event', 'shakespeare-death');
    await expect(stage).toHaveAttribute('data-last-focus-place', 'stratford-upon-avon');
    await expect(stage).toHaveAttribute('data-last-focus-flash-ms', '420');
    await expect(stage).toHaveAttribute('data-last-focus-pan-ms', '900');
    await expect(page.locator('[data-testid="play-toggle"]')).toHaveAttribute('aria-pressed', 'false');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
