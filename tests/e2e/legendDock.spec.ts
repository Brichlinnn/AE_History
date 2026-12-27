import { expect, test } from '@playwright/test';
import { closeAtlas, launchAtlas, waitForAtlasReady } from './atlasApp';

test('v17 compact map-key dock: no technical/source text, unified short country names, explicit switches, smaller overlay and persistence', async () => {
  test.setTimeout(60_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const panel = page.locator('[data-testid="stream-panel"]');
    const toggle = page.locator('[data-testid="legend-toggle"]');
    const dock = page.locator('[data-testid="map-key-dock-panel"]');
    const meta = page.locator('.legend-toggle-meta');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.legend-toggle-title')).toContainText('图例与图层');
    await expect(meta).toHaveText('2 / 3');
    expect(await panel.innerText()).not.toMatch(/Public Domain|Natural Earth|Wikipedia|来源待核|seed|非精确边界|默认关闭/i);

    const listHeightBefore = await page.locator('[data-testid="stream-scroll"]').evaluate((el) => el.clientHeight);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(dock).toBeVisible();
    const dockText = await dock.innerText();
    expect(dockText).not.toMatch(/Public Domain|Natural Earth|Wikipedia|来源待核|seed|非精确边界|默认关闭|可独立关闭|按年代|跨大西洋|世界背景|底图：|事件来源：/i);
    expect(dockText).not.toMatch(/（按年代）/);
    await expect(dock).toContainText('地图图层');
    await expect(dock).not.toContainText('地图图层 · 可独立关闭');
    await expect(dock.locator('.legend-heading')).toHaveText(['事件标记', '地图图层']);
    await expect(dock.locator('.legend-source')).toHaveCount(0);
    await expect(dock.locator('.legend-layer-note')).toHaveCount(0);
    await expect(dock.locator('.legend-layer-dot')).toHaveCount(0);

    // Country legend uses exactly the same short macro labels as the filter menu.
    const legendLabels = await dock.locator('.legend-country').evaluateAll((els) => els.map((el) => el.textContent?.trim() ?? ''));
    expect(legendLabels).toEqual(['英国 / 英属', '美国 / 英属北美', '英美共有', '其他']);
    await page.locator('[data-testid="stream-filter-country"]').click();
    const filterLabels = await Promise.all(['UK', 'US', 'BOTH', 'OTHER'].map(async (code) =>
      (await page.locator(`[data-testid="stream-filter-country-option-${code}"]`).innerText()).trim(),
    ));
    expect(filterLabels).toEqual(legendLabels);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('aria-expanded', 'false');

    await expect(dock).toContainText('圆点大小 · 重要度');
    await expect(dock).toContainText('1–5');
    await expect(dock).toContainText('当年代关键地点');
    await expect(dock).toContainText('当前窗口有事件');
    await expect(page.locator('[data-testid="legend-hatch-note"]')).toHaveText('斜线：未细分/属地兜底示意');
    await expect(page.locator('[data-testid="legend-modern-note"]')).toHaveText('现代参考边界：亮色虚线');
    await expect(dock).not.toContainText('默认关闭');

    const layerButtons = dock.locator('.legend-layer-toggle');
    await expect(layerButtons).toHaveCount(3);
    for (const [testId, label, pressed, state] of [
      ['map-layer-territories', '历史疆域', 'true', '开'],
      ['map-layer-labels', '周边标注', 'true', '开'],
      ['map-layer-modern-boundaries', '现代参考边界', 'false', '关'],
    ] as const) {
      const button = page.locator(`[data-testid="${testId}"]`);
      await expect(button).toContainText(label);
      await expect(button).toHaveAttribute('aria-pressed', pressed);
      await expect(page.locator(`[data-testid="${testId}-state"]`)).toHaveText(state);
      await expect(button.locator('.legend-layer-switch')).toHaveCount(1);
      await expect(button.locator('.legend-layer-knob')).toHaveCount(1);
      const title = (await button.getAttribute('title')) ?? '';
      expect(title).not.toMatch(/seed|非精确边界|来源待核/i);
    }
    const stage = page.locator('[data-testid="map-stage"]');
    await expect(stage).toHaveAttribute('data-map-layer-territories', 'on');
    await expect(stage).toHaveAttribute('data-map-layer-labels', 'on');
    await expect(stage).toHaveAttribute('data-map-layer-modern-boundaries', 'off');
    const switchGeometry = await layerButtons.evaluateAll((els) => els.map((el) => {
      const sw = el.querySelector('.legend-layer-switch')!;
      const knob = el.querySelector('.legend-layer-knob')!;
      const css = getComputedStyle(sw);
      const knobCss = getComputedStyle(knob);
      return { width: sw.getBoundingClientRect().width, height: sw.getBoundingClientRect().height, bg: css.backgroundColor, transform: knobCss.transform };
    }));
    expect(switchGeometry[0].width).toBe(28);
    expect(switchGeometry[0].height).toBe(16);
    expect(switchGeometry[0].bg).not.toBe(switchGeometry[2].bg);
    expect(switchGeometry[0].transform).not.toBe(switchGeometry[2].transform);
    expect(switchGeometry[2].transform).toBe('none');

    // Compact overlay: clearly smaller than the old 330.55px tray, fits without
    // internal scrolling, and does not alter the event list's measured height.
    const dockBox = (await dock.boundingBox())!;
    expect(dockBox.height).toBeGreaterThan(180);
    expect(dockBox.height).toBeLessThan(310);
    const dockOverflow = await dock.evaluate((el) => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight }));
    expect(dockOverflow.scrollHeight).toBeLessThanOrEqual(dockOverflow.clientHeight + 1);
    expect(await page.locator('[data-testid="stream-scroll"]').evaluate((el) => el.clientHeight)).toBe(listHeightBefore);
    expect(dockBox.x).toBeGreaterThanOrEqual((await panel.boundingBox())!.x - 1);
    expect(dockBox.x + dockBox.width).toBeLessThanOrEqual((await panel.boundingBox())!.x + (await panel.boundingBox())!.width + 1);

    // Explicit on/off text and switch state stay in sync with aria/stage and
    // survive reload (existing map-layers key + keyDockExpanded layout key).
    await page.locator('[data-testid="map-layer-modern-boundaries"]').click();
    await expect(page.locator('[data-testid="map-layer-modern-boundaries"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="map-layer-modern-boundaries-state"]')).toHaveText('开');
    await expect(stage).toHaveAttribute('data-map-layer-modern-boundaries', 'on');
    await expect(meta).toHaveText('3 / 3');
    await page.locator('[data-testid="map-layer-territories"]').click();
    await expect(page.locator('[data-testid="map-layer-territories-state"]')).toHaveText('关');
    await expect(stage).toHaveAttribute('data-map-layer-territories', 'off');
    await expect(meta).toHaveText('2 / 3');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAtlasReady(context);
    await expect(page.locator('[data-testid="legend-toggle"]')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-testid="map-layer-modern-boundaries"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="map-layer-modern-boundaries-state"]')).toHaveText('开');
    await expect(page.locator('[data-testid="map-layer-territories"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-testid="map-layer-territories-state"]')).toHaveText('关');
    await expect(page.locator('.legend-toggle-meta')).toHaveText('2 / 3');
    await expect(page.locator('[data-testid="map-stage"]')).toHaveAttribute('data-map-layer-modern-boundaries', 'on');
    await expect(page.locator('[data-testid="map-stage"]')).toHaveAttribute('data-map-layer-territories', 'off');
    await expect(page.locator('[data-testid="map-stage"]')).toHaveAttribute('data-modern-boundary-line-visible', 'visible');
    await expect(page.locator('[data-testid="map-stage"]')).toHaveAttribute('data-modern-boundary-glow-visible', 'visible');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
