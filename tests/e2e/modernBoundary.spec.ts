import { expect, test, type Page } from '@playwright/test';
import { dateToDayIndex } from '../../src/lib/time';
import { closeAtlas, launchAtlas } from './atlasApp';

async function seekDate(page: Page, date: string): Promise<void> {
  await page.locator('[data-testid="timeline-slider"]').evaluate((element, value) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(element, String(value));
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }, dateToDayIndex(date));
}

function zoomValue(expression: unknown, zoom: number): number {
  if (!Array.isArray(expression) || expression[0] !== 'interpolate') throw new Error('expected zoom interpolation');
  const stops = expression.slice(3).map(Number);
  for (let index = 0; index < stops.length - 2; index += 2) {
    if (zoom <= stops[index]) return stops[index + 1];
    if (zoom <= stops[index + 2]) {
      const t = (zoom - stops[index]) / (stops[index + 2] - stops[index]);
      return stops[index + 1] + t * (stops[index + 3] - stops[index + 1]);
    }
  }
  return stops[stops.length - 1];
}

async function screenshotDiff(page: Page, off: Buffer, on: Buffer) {
  return page.evaluate(async ({ before, after }) => {
    const decode = async (base64: string) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, image.width, image.height);
    };
    const a = await decode(before);
    const b = await decode(after);
    if (a.width !== b.width || a.height !== b.height) throw new Error('screenshot dimensions differ');
    let changed = 0;
    let brightCooled = 0;
    let maxDelta = 0;
    let sumDelta = 0;
    for (let i = 0; i < a.data.length; i += 4) {
      const dr = Math.abs(a.data[i] - b.data[i]);
      const dg = Math.abs(a.data[i + 1] - b.data[i + 1]);
      const db = Math.abs(a.data[i + 2] - b.data[i + 2]);
      const delta = dr + dg + db;
      if (delta > 24) changed += 1;
      sumDelta += delta;
      if (delta > maxDelta) maxDelta = delta;
      const beforeSum = a.data[i] + a.data[i + 1] + a.data[i + 2];
      const afterSum = b.data[i] + b.data[i + 1] + b.data[i + 2];
      if (afterSum > beforeSum + 24 && b.data[i + 2] >= b.data[i] - 2) brightCooled += 1;
    }
    return { width: a.width, height: a.height, pixels: a.data.length / 4, changed, brightCooled, maxDelta, meanDelta: sumDelta / (a.data.length / 4) };
  }, { before: off.toString('base64'), after: on.toString('base64') });
}

test('v19 modern reference boundaries: default-hidden, both layers toggle globally with explicit cool dashed style above historical outlines; legend hint stays compact', async () => {
  test.setTimeout(90_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const stage = page.locator('[data-testid="map-stage"]');
    const dock = page.locator('[data-testid="map-key-dock-panel"]');
    await expect(stage).toHaveAttribute('data-modern-boundary-line-visible', 'none');
    await expect(stage).toHaveAttribute('data-modern-boundary-glow-visible', 'none');
    await expect(stage).toHaveAttribute('data-map-layer-modern-boundaries', 'off');
    const order = (await stage.getAttribute('data-modern-boundary-layer-order')).split(',');
    expect(order.indexOf('territories-fill')).toBeLessThan(order.indexOf('territories-outline'));
    expect(order.indexOf('territories-outline')).toBeLessThan(order.indexOf('countries-modern-glow'));
    expect(order.indexOf('countries-modern-glow')).toBeLessThan(order.indexOf('countries-outline'));
    expect(order.at(-1)).toBe('countries-outline');
    expect(order).toContain('territories-internal-outline');

    const style = JSON.parse((await stage.getAttribute('data-modern-boundary-style')) ?? '{}');
    expect(style.lineColor).toBe('#e6f4ff');
    expect(style.lineOpacity).toBeGreaterThanOrEqual(0.8);
    expect(style.lineOpacity).toBeLessThanOrEqual(0.95);
    expect(style.lineDash).toEqual([5, 4]);
    expect(zoomValue(style.lineWidth, 1.5)).toBeCloseTo(1.2, 1);
    expect(zoomValue(style.lineWidth, 4)).toBeCloseTo(1.5, 1);
    expect(zoomValue(style.lineWidth, 6)).toBeCloseTo(1.9, 1);
    expect(zoomValue(style.lineWidth, 12)).toBeGreaterThanOrEqual(1.8);
    expect(zoomValue(style.lineWidth, 12)).toBeLessThanOrEqual(2.8);
    expect(style.glowColor).toBe('#06131d');
    expect(style.glowOpacity).toBeGreaterThanOrEqual(0.35);
    expect(style.glowOpacity).toBeLessThanOrEqual(0.55);
    for (const zoom of [1.5, 3, 6, 10, 12]) {
      const width = zoomValue(style.glowWidth, zoom);
      expect(width).toBeGreaterThanOrEqual(3);
      expect(width).toBeLessThanOrEqual(4);
    }

    await page.locator('[data-testid="legend-toggle"]').click();
    await expect(dock).toBeVisible();
    await expect(page.locator('[data-testid="legend-modern-note"]')).toHaveText('现代参考边界：亮色虚线');
    const dockText = await dock.innerText();
    expect(dockText).not.toMatch(/Public Domain|Natural Earth|Wikipedia|来源待核|seed|非精确边界|默认关闭/i);
    const dockBox = await dock.boundingBox();
    expect(dockBox!.height).toBeLessThan(310);
    const modern = page.locator('[data-testid="map-layer-modern-boundaries"]');
    const meta = page.locator('.legend-toggle-meta');
    await expect(modern).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-testid="map-layer-modern-boundaries-state"]')).toHaveText('关');
    await expect(meta).toHaveText('2 / 3');
    await modern.click();
    await expect(modern).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="map-layer-modern-boundaries-state"]')).toHaveText('开');
    await expect(meta).toHaveText('3 / 3');
    await expect(stage).toHaveAttribute('data-map-layer-modern-boundaries', 'on');
    await expect(stage).toHaveAttribute('data-modern-boundary-line-visible', 'visible');
    await expect(stage).toHaveAttribute('data-modern-boundary-glow-visible', 'visible');

    // Turning it off hides both layers immediately and updates count/state.
    await modern.click();
    await expect(modern).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-testid="map-layer-modern-boundaries-state"]')).toHaveText('关');
    await expect(meta).toHaveText('2 / 3');
    await expect(stage).toHaveAttribute('data-modern-boundary-line-visible', 'none');
    await expect(stage).toHaveAttribute('data-modern-boundary-glow-visible', 'none');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('v19 modern reference boundaries render over every sampled year and regional view; on is clearly brighter and off restores the original frame', async () => {
  test.setTimeout(180_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const stage = page.locator('[data-testid="map-stage"]');
    await page.locator('[data-testid="legend-toggle"]').click();
    const modern = page.locator('[data-testid="map-layer-modern-boundaries"]');
    await expect(page.locator('[data-testid="map-key-dock-panel"]')).toBeVisible();
    const setModern = async (on: boolean) => {
      if ((await modern.getAttribute('aria-pressed')) !== String(on)) await modern.click();
      await expect(stage).toHaveAttribute('data-modern-boundary-line-visible', on ? 'visible' : 'none');
      await expect(stage).toHaveAttribute('data-modern-boundary-glow-visible', on ? 'visible' : 'none');
      await page.waitForTimeout(220);
    };
    const shoot = async () => stage.screenshot({ type: 'png', animations: 'disabled' });
    const results: Array<Record<string, number | string>> = [];
    const savedFrames = new Map<number, { off: Buffer; on: Buffer }>();
    await setModern(false);
    for (const year of [1654, 1700, 1776, 1812, 1848, 1945, 1997, 2025]) {
      await seekDate(page, `${year}-07-01`);
      await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText(`${year}-01-01`);
      await setModern(false);
      const off = await shoot();
      await setModern(true);
      const on = await shoot();
      if (year === 1776) savedFrames.set(year, { off, on });
      const diff = await screenshotDiff(page, off, on);
      results.push({ state: `${year} · 广域`, ...diff });
      expect(diff.changed, JSON.stringify(diff)).toBeGreaterThan(1_500);
      expect(diff.brightCooled, JSON.stringify(diff)).toBeGreaterThan(500);
      expect(diff.maxDelta).toBeGreaterThan(80);
    }
    await seekDate(page, '1776-07-01');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1776-01-01');
    await setModern(false);
    const visibleOffAgain = await shoot();
    const restored = await screenshotDiff(page, savedFrames.get(1776)!.off, visibleOffAgain);
    // The off frame after all toggling/years matches the untouched default
    // (only negligible antialias/UI drift is allowed; no ghost boundary line).
    expect(restored.meanDelta, JSON.stringify(restored)).toBeLessThan(0.05);
    expect(restored.changed, JSON.stringify(restored)).toBeLessThan(250);

    const homeCenter = await stage.getAttribute('data-map-center');
    const homeZoom = Number(await stage.getAttribute('data-map-zoom'));
    for (const view of ['us', 'uk', 'atlantic'] as const) {
      await page.locator(`[data-testid="map-view-${view}"]`).click();
      if (view === 'atlantic') {
        await expect.poll(() => stage.getAttribute('data-map-center'), { timeout: 5_000 }).toBe(homeCenter);
        await expect.poll(async () => Number(await stage.getAttribute('data-map-zoom')), { timeout: 5_000 }).toBeCloseTo(homeZoom, 1);
      } else {
        await expect.poll(async () => {
          const [lon, lat] = ((await stage.getAttribute('data-map-center')) ?? '').split(',').map(Number);
          return view === 'us' ? lon > -130 && lon < -60 && lat > 24 && lat < 56 : lon > -15 && lon < 5 && lat > 49 && lat < 61;
        }, { timeout: 5_000 }).toBe(true);
      }
      await page.waitForTimeout(950);
      await setModern(false);
      const off = await shoot();
      await setModern(true);
      const on = await shoot();
      const diff = await screenshotDiff(page, off, on);
      results.push({ state: `1776 · ${view}`, ...diff });
      expect(diff.changed, JSON.stringify(diff)).toBeGreaterThan(1_000);
      expect(diff.brightCooled, JSON.stringify(diff)).toBeGreaterThan(350);
    }
    console.log('V19_MODERN_DIFFS', JSON.stringify(results));
    expect(results).toHaveLength(11);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
