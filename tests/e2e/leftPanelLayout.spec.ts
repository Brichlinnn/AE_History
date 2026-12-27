import { expect, test, type Page } from '@playwright/test';
import { dateToDayIndex } from '../../src/lib/time';
import {
  chooseSelectOption,
  closeAtlas,
  launchAtlas,
  setKeyDockExpanded,
  waitForAtlasReady,
} from './atlasApp';

async function seekTimelineToDate(page: Page, date: string): Promise<void> {
  await page.locator('[data-testid="timeline-slider"]').evaluate((element, nextValue) => {
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, String(nextValue));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, dateToDayIndex(date));
}

async function holdKey(page: Page, code: string, ms: number): Promise<void> {
  await page.keyboard.down(code);
  await page.waitForTimeout(ms);
  await page.keyboard.up(code);
}

async function panelWidth(page: Page): Promise<number> {
  return Math.round((await page.locator('[data-testid="stream-panel"]').boundingBox())?.width ?? 0);
}

test('stage3 final layout: prominent badge, compact header, no redundant hints, overlay key dock does not reflow list', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const panel = page.locator('[data-testid="stream-panel"]');
    const toggle = page.locator('[data-testid="legend-toggle"]');
    const dockPanel = page.locator('[data-testid="map-key-dock-panel"]');
    await expect(panel).toHaveAttribute('data-panel-collapsed', 'false');
    await expect(panel).toHaveCSS('width', '334px');
    expect(await panelWidth(page)).toBe(334);
    await expect(page.locator('.stream-panel .eyebrow')).toHaveCount(0);
    await expect(page.locator('.stream-sort-note')).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-counts"]')).toHaveCount(0);
    await expect(page.locator('h2').first()).toHaveText('时间窗事件');
    const total = page.locator('[data-testid="stream-total"]');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 1 条事件');
    const badgeStyle = await total.evaluate((el) => {
      const css = getComputedStyle(el);
      return { background: css.backgroundColor, border: css.borderTopColor, fontSize: Number.parseFloat(css.fontSize), radius: css.borderRadius, strong: Number.parseFloat(getComputedStyle(el.querySelector('strong')!).fontSize) };
    });
    expect(badgeStyle.background).not.toBe('rgba(0, 0, 0, 0)');
    expect(badgeStyle.border).not.toBe('rgba(0, 0, 0, 0)');
    expect(badgeStyle.strong).toBeGreaterThanOrEqual(16);
    expect(badgeStyle.radius).not.toBe('0px');
    await expect(page.locator('[data-testid="stream-window"]')).toHaveText('当前窗口：1700-01-01 至 1700-12-31');
    const windowStyle = await page.locator('[data-testid="stream-window"]').evaluate((el) => {
      const css = getComputedStyle(el);
      return { border: css.borderTopWidth, background: css.backgroundColor };
    });
    expect(windowStyle.border).toBe('0px');
    expect(windowStyle.background).toBe('rgba(0, 0, 0, 0)');
    const panelOverflow = await panel.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
    expect(panelOverflow.scrollWidth).toBeLessThanOrEqual(panelOverflow.clientWidth + 1);

    // The bottom dock is collapsed by default; expanding it is a true overlay:
    // the list's measured height/scroll area is unchanged and Escape closes it.
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(dockPanel).toHaveCount(0);
    expect(await page.locator('[data-testid="stream-scroll"]').evaluate((el) => el.clientHeight)).toBeGreaterThan(300);
    const listHeightBefore = await page.locator('[data-testid="stream-scroll"]').evaluate((el) => el.clientHeight);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(dockPanel).toBeVisible();
    await expect(dockPanel).toContainText('Natural Earth');
    await expect(dockPanel).toContainText('简化示意');
    await expect(dockPanel.locator('[data-testid^="map-layer-"]')).toHaveCount(3);
    const overlay = await dockPanel.evaluate((el) => {
      const css = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const panelRect = document.querySelector('[data-testid="stream-panel"]')!.getBoundingClientRect();
      return { position: css.position, maxHeight: css.maxHeight, overflowY: css.overflowY, top: r.top, bottom: r.bottom, left: r.left, right: r.right, panelLeft: panelRect.left, panelRight: panelRect.right };
    });
    expect(overlay.position).toBe('absolute');
    expect(overlay.overflowY).toBe('auto');
    expect(overlay.maxHeight).not.toBe('none');
    expect(overlay.left).toBeGreaterThanOrEqual(overlay.panelLeft - 1);
    expect(overlay.right).toBeLessThanOrEqual(overlay.panelRight + 1);
    expect(overlay.bottom).toBeLessThanOrEqual((await toggle.boundingBox())!.y + 1);
    expect(await page.locator('[data-testid="stream-scroll"]').evaluate((el) => el.clientHeight)).toBe(listHeightBefore);
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(dockPanel).toHaveCount(0);
    await expect(toggle).toBeFocused();
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('stage3 SelectMenu: dark listbox, ARIA combobox, keyboard selection and no global shortcut leakage', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const sort = page.locator('[data-testid="stream-sort"]');
    await page.locator('[data-testid="preset-1776"]').click();
    await expect(sort).toHaveAttribute('role', 'combobox');
    await expect(sort).toHaveAttribute('aria-haspopup', 'listbox');
    await expect(sort).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[data-testid="stream-sort-listbox"]')).toHaveCount(0);
    await sort.focus();
    await page.keyboard.press('Space');
    await expect(sort).toHaveAttribute('aria-expanded', 'true');
    const listbox = page.locator('[data-testid="stream-sort-listbox"]');
    await expect(listbox).toBeVisible();
    await expect(listbox).toHaveAttribute('role', 'listbox');
    await expect(listbox.locator('[role="option"]')).toHaveCount(3);
    const dark = await listbox.evaluate((el) => {
      const css = getComputedStyle(el);
      return { background: css.backgroundColor, color: css.color, border: css.borderTopColor };
    });
    expect(dark.background).toBe('rgb(10, 29, 40)');
    expect(dark.color).not.toBe('rgb(0, 0, 0)');
    const selected = page.locator('[data-testid="stream-sort-option-importance-desc"]');
    await expect(selected).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-testid="stream-sort-option-date-asc"]')).toHaveClass(/is-active/);
    await expect(sort).toHaveAttribute('aria-activedescendant', 'stream-sort-option-1');
    await page.keyboard.press('Enter');
    await expect(sort).toHaveAttribute('aria-expanded', 'false');
    await expect(sort).toHaveAttribute('data-value', 'date-asc');
    await expect(sort).toBeFocused();
    await expect(page.locator('[data-testid="stream-item"]').first()).toHaveAttribute('data-event-id', 'common-sense');
    expect(await page.locator('[data-testid="current-anchor-date"]').innerText()).toBe('1776-01-01');
    expect(await page.locator('[data-testid="app-root"]').getAttribute('data-playback-mode')).toBe('userPaused');

    // ArrowUp/Down opens when closed; End moves to the last option; Escape only closes.
    await page.keyboard.press('ArrowDown');
    await expect(sort).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('End');
    await expect(sort).toHaveAttribute('aria-activedescendant', 'stream-sort-option-2');
    await page.keyboard.press('Escape');
    await expect(sort).toHaveAttribute('aria-expanded', 'false');
    await expect(sort).toHaveAttribute('data-value', 'date-asc');
    await expect(sort).toBeFocused();
    expect(await page.locator('[data-testid="current-anchor-date"]').innerText()).toBe('1776-01-01');
    await page.keyboard.press('Space');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(sort).toHaveAttribute('data-value', 'date-desc');
    await expect(page.locator('[data-testid="stream-item"]').first()).toHaveAttribute('data-event-id', 'battle-trenton');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(5);
    await expect(page.locator('[data-testid="app-root"]')).toHaveAttribute('data-playback-mode', 'userPaused');

    // Hover/pointer selection in the country menu uses the same dark theme.
    await page.locator('[data-testid="stream-filter-country"]').click();
    const countryList = page.locator('[data-testid="stream-filter-country-listbox"]');
    await expect(countryList).toBeVisible();
    expect(await countryList.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(10, 29, 40)');
    await page.locator('[data-testid="stream-filter-country-option-OTHER"]').click();
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'OTHER');
    await expect(page.locator('[data-testid="stream-filter-summary"]')).toContainText('其他（世界背景）');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('stage3 layout prefs: collapse rail, keyboard/pointer width clamp, persistence across reload; filters/sort reset', async () => {
  test.setTimeout(60_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const panel = page.locator('[data-testid="stream-panel"]');
    const handle = page.locator('[data-testid="stream-resize-handle"]');
    const collapse = page.locator('[data-testid="stream-panel-collapse"]');
    await expect(handle).toHaveAttribute('aria-valuemin', '300');
    await expect(handle).toHaveAttribute('aria-valuemax', '400');
    await expect(handle).toHaveAttribute('aria-valuenow', '334');
    const anchorBefore = await page.locator('[data-testid="current-anchor-date"]').innerText();
    const centerBefore = await page.locator('[data-testid="map-stage"]').getAttribute('data-map-center');
    const modeBefore = await page.locator('[data-testid="app-root"]').getAttribute('data-playback-mode');
    await handle.focus();
    await page.keyboard.press('ArrowRight');
    await expect(handle).toHaveAttribute('aria-valuenow', '350');
    expect(await panelWidth(page)).toBe(350);
    await page.keyboard.press('End');
    await expect(handle).toHaveAttribute('aria-valuenow', '400');
    expect(await panelWidth(page)).toBe(400);
    await page.keyboard.press('ArrowLeft');
    await expect(handle).toHaveAttribute('aria-valuenow', '384');
    await page.keyboard.press('Home');
    await expect(handle).toHaveAttribute('aria-valuenow', '300');
    await page.keyboard.press('Enter');
    await expect(handle).toHaveAttribute('aria-valuenow', '334');
    expect(await page.locator('[data-testid="current-anchor-date"]').innerText()).toBe(anchorBefore);
    expect(await page.locator('[data-testid="map-stage"]').getAttribute('data-map-center')).toBe(centerBefore);
    expect(await page.locator('[data-testid="app-root"]').getAttribute('data-playback-mode')).toBe(modeBefore);
    // Pointer drag also clamps to the approved range.
    const box = (await handle.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + 140);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 52, box.y + 140, { steps: 5 });
    await page.mouse.up();
    await expect(handle).toHaveAttribute('aria-valuenow', '386');
    expect(await panelWidth(page)).toBe(386);
    await handle.dblclick();
    await expect(handle).toHaveAttribute('aria-valuenow', '334');

    // Collapse → rail with focused expand button → keyboard expand restores width and focus.
    await collapse.click();
    await expect(panel).toHaveAttribute('data-panel-collapsed', 'true');
    await expect(panel).toHaveCSS('width', '48px');
    await expect(page.locator('[data-testid="stream-panel-expand"]')).toBeFocused();
    await expect(page.locator('[data-testid="stream-total"]')).toContainText('1');
    expect(await page.locator('[data-testid="current-anchor-date"]').innerText()).toBe(anchorBefore);
    await page.keyboard.press('Enter');
    await expect(panel).toHaveAttribute('data-panel-collapsed', 'false');
    await expect(collapse).toBeFocused();
    expect(await panelWidth(page)).toBe(334);

    // Arrange a non-default layout plus non-default filters/sort, reload, and
    // verify only collapsed/width/keyDockExpanded survived.
    await handle.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(handle).toHaveAttribute('aria-valuenow', '366');
    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await chooseSelectOption(page, 'stream-sort', 'date-desc');
    await setKeyDockExpanded(page, true);
    await expect(page.locator('[data-testid="legend-toggle"]')).toHaveAttribute('aria-expanded', 'true');
    const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem('uk-us-history-atlas.left-panel.v1') ?? 'null'));
    expect(saved).toEqual({ collapsed: false, width: 366, keyDockExpanded: true });
    await collapse.click();
    await expect(panel).toHaveAttribute('data-panel-collapsed', 'true');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAtlasReady(context);
    await expect(page.locator('[data-testid="stream-panel"]')).toHaveAttribute('data-panel-collapsed', 'true');
    expect(await panelWidth(page)).toBe(48);
    const savedAfterCollapse = await page.evaluate(() => JSON.parse(window.localStorage.getItem('uk-us-history-atlas.left-panel.v1') ?? 'null'));
    expect(savedAfterCollapse).toEqual({ collapsed: true, width: 366, keyDockExpanded: true });
    await page.locator('[data-testid="stream-panel-expand"]').click();
    expect(await panelWidth(page)).toBe(366);
    await expect(page.locator('[data-testid="legend-toggle"]')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'ALL');
    await expect(page.locator('[data-testid="stream-sort"]')).toHaveAttribute('data-value', 'importance-desc');
    await expect(page.locator('[data-testid="stream-filter-summary"]')).toHaveCount(0);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('stage3 focus isolation: Space/arrows/WASD on clear, menus, collapse and dock controls do not play, step years or pan', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const date = page.locator('[data-testid="current-anchor-date"]');
    const anchor = await date.innerText();
    const camera = await stage.getAttribute('data-map-center');
    const zoom = await stage.getAttribute('data-map-zoom');
    const mode = await root.getAttribute('data-playback-mode');
    const expectNoGlobalEffects = async () => {
      await expect(root).toHaveAttribute('data-playback-mode', mode);
      await expect(date).toHaveText(anchor);
      await expect(stage).toHaveAttribute('data-map-center', camera ?? '');
      await expect(stage).toHaveAttribute('data-map-zoom', zoom ?? '');
    };

    // Search clear is a button inside the marked search control scope.
    const search = page.locator('[data-testid="search-input"]');
    await search.fill('Boston');
    const clearSearch = page.locator('.search-clear');
    await expect(clearSearch).toBeVisible();
    await clearSearch.focus();
    await page.keyboard.press('Space');
    await expect(search).toHaveValue('');
    await expect(root).toHaveAttribute('data-playback-mode', mode);
    await search.blur();

    // Custom menu trigger: Space opens (not play), arrows move active option
    // (not the timeline), WASD on the closed trigger cannot pan the map.
    const sort = page.locator('[data-testid="stream-sort"]');
    await sort.focus();
    await holdKey(page, 'KeyW', 170);
    await expectNoGlobalEffects();
    await page.keyboard.press('Space');
    await expect(sort).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(sort).toHaveAttribute('aria-expanded', 'true');
    await expectNoGlobalEffects();
    await page.keyboard.press('Escape');
    await expect(sort).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Space');
    await page.keyboard.press('Enter');
    await expect(sort).toHaveAttribute('data-value', 'importance-desc');
    await expectNoGlobalEffects();
    await sort.blur();

    // Clear-filter button owns Space: it clears filters instead of playing.
    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    const clearFilters = page.locator('[data-testid="stream-filter-clear"]');
    await clearFilters.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'ALL');
    await expect(page.locator('[data-testid="stream-filter-clear"]')).toHaveCount(0);
    await expectNoGlobalEffects();

    // Collapse/expand buttons own Space and Enter; they never start playback.
    const collapse = page.locator('[data-testid="stream-panel-collapse"]');
    await collapse.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('[data-testid="stream-panel"]')).toHaveAttribute('data-panel-collapsed', 'true');
    await expect(page.locator('[data-testid="stream-panel-expand"]')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.locator('[data-testid="stream-panel"]')).toHaveAttribute('data-panel-collapsed', 'false');
    await expect(collapse).toBeFocused();
    await expectNoGlobalEffects();

    // Dock toggle/dock body own Space and Escape; Escape closes only the dock.
    const legendToggle = page.locator('[data-testid="legend-toggle"]');
    await legendToggle.focus();
    await page.keyboard.press('Space');
    await expect(legendToggle).toHaveAttribute('aria-expanded', 'true');
    await expectNoGlobalEffects();
    const layerToggle = page.locator('[data-testid="map-layer-labels"]');
    await layerToggle.focus();
    await page.keyboard.press('Space');
    await expect(layerToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(stage).toHaveAttribute('data-map-layer-labels', 'off');
    await page.keyboard.press('Escape');
    await expect(legendToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(legendToggle).toBeFocused();
    await expectNoGlobalEffects();
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('stage3 empty states: no duplicate year presets; filtered empty clear/next scoped event and disabled no-next explanation', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    await seekTimelineToDate(page, '1601-07-01');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1601-01-01');
    await expect(page.locator('[data-testid="stream-empty"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-empty"] .empty-year-button')).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-empty"] button')).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-empty"]')).toContainText('此时间窗暂无历史事件');

    await seekTimelineToDate(page, '1741-07-15');
    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await expect(page.locator('[data-testid="stream-filter-empty"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-filter-clear-empty"]')).toBeVisible();
    const nextButton = page.locator('[data-testid="stream-empty-next-event"]');
    await expect(nextButton).toBeVisible();
    await expect(nextButton).toBeEnabled();
    await nextButton.click();
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'UK');
    await expect(page.locator('[data-testid="current-anchor-date"]')).not.toHaveText('1741-01-01');
    await expect(page.locator('[data-testid="detail-panel"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-filter-empty"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-item"]')).not.toHaveCount(0);
    await page.keyboard.press('Escape');

    // At the end of the timeline a UK+war combination has no later matching
    // event; the next button is disabled with an explicit explanation.
    await page.locator('[data-testid="preset-2025"]').click();
    await chooseSelectOption(page, 'stream-filter-category', 'war');
    await expect(page.locator('[data-testid="stream-filter-empty"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-empty-next-event"]')).toBeDisabled();
    await expect(page.locator('[data-testid="stream-empty-no-next"]')).toContainText('当前筛选下之后没有更多事件');
    await page.locator('[data-testid="stream-filter-clear-empty"]').click();
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'ALL');
    await expect(page.locator('[data-testid="stream-filter-category"]')).toHaveAttribute('data-value', 'ALL');
    await expect(page.locator('[data-testid="stream-item"]')).not.toHaveCount(0);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
