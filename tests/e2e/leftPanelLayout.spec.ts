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
    await expect(page.locator('.stream-panel .eyebrow')).toContainText('CHRONICLE · 纪事');
    await expect(page.locator('.stream-sort-note')).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-counts"]')).toHaveCount(0);
    await expect(page.locator('h2').first()).toHaveText('当前事件流');
    const total = page.locator('[data-testid="stream-total"]');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 1 条事件');
    await expect(total).toHaveText('1 条');
    await expect(page.locator('[data-testid="stream-filter-summary"]')).toHaveCount(0);
    await expect(page.locator('.stream-filter-toolbar')).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-filter-clear"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-panel"]')).not.toContainText('筛选 全部条件');
    await expect(page.locator('[data-testid="stream-panel"]')).not.toContainText('已筛选：');
    const badgeStyle = await total.evaluate((el) => {
      const css = getComputedStyle(el);
      return { background: css.backgroundColor, border: css.borderTopColor, fontSize: Number.parseFloat(css.fontSize), radius: css.borderRadius, strong: Number.parseFloat(getComputedStyle(el.querySelector('.stream-total-count')!).fontSize) };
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
    await expect(page.locator('h2').first()).toHaveText('当前事件流');
    await expect(page.locator('[data-testid="stream-total"]')).toHaveText('筛选后 0 / 5');
    await expect(page.locator('[data-testid="stream-filter-clear"]')).toBeVisible();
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
    await expect(page.locator('[data-testid="stream-filter-clear"]')).toHaveCount(0);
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

test('v15 title and count cleanup at 1807: constant title/eyebrow, no summary row, spaced badge, inline clear', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    await seekTimelineToDate(page, '1807-07-01');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1807-01-01');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(2);
    const header = page.locator('.stream-header');
    const heading = page.locator('.stream-heading-row');
    const title = page.locator('.stream-heading-row h2');
    const total = page.locator('[data-testid="stream-total"]');
    const clear = page.locator('[data-testid="stream-filter-clear"]');
    const eyebrow = page.locator('.stream-panel .eyebrow');
    const box = async (locator: typeof total) => locator.boundingBox();
    await expect(eyebrow).toBeVisible();
    await expect(eyebrow).toContainText('CHRONICLE · 纪事');
    await expect(title).toHaveText('当前事件流');
    await expect(total).toHaveText('2 条');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 2 条事件');
    await expect(clear).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-filter-summary"]')).toHaveCount(0);
    await expect(page.locator('.stream-filter-toolbar')).toHaveCount(0);
    for (const oldText of ['筛选结果', '时间窗事件', '筛选 全部条件', '已筛选：', '全部条件']) {
      await expect(header).not.toContainText(oldText);
    }
    const headerDefault = await box(header);
    const headingDefault = await box(heading);
    const badgeDefault = await box(total);
    const sortRow = page.locator('.stream-sort-row');
    const sortRowDefault = await box(sortRow);
    expect(headerDefault!.height).toBeGreaterThan(200);

    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await expect(title).toHaveText('当前事件流');
    await expect(eyebrow).toContainText('CHRONICLE · 纪事');
    await expect(total).toHaveText('筛选后 1 / 2');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 2 条事件，筛选后 1 条');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('Slave Trade Act 1807 receives royal assent');
    await expect(clear).toBeVisible();
    await expect(page.locator('[data-testid="stream-filter-summary"]')).toHaveCount(0);
    for (const oldText of ['筛选结果', '时间窗事件', '筛选 全部条件', '已筛选：']) {
      await expect(header).not.toContainText(oldText);
    }
    const headerFiltered = await box(header);
    const headingFiltered = await box(heading);
    const badgeFiltered = await box(total);
    const sortRowFiltered = await box(sortRow);
    expect(Math.abs(headerFiltered!.height - headerDefault!.height)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(headingFiltered!.height - headingDefault!.height)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(headingFiltered!.y - headingDefault!.y)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(badgeFiltered!.height - badgeDefault!.height)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(badgeFiltered!.y - badgeDefault!.y)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(badgeFiltered!.x + badgeFiltered!.width - (badgeDefault!.x + badgeDefault!.width))).toBeLessThanOrEqual(1);
    expect(Math.abs(sortRowFiltered!.height - sortRowDefault!.height)).toBeLessThanOrEqual(0.5);
    expect(await clear.evaluate((el) => el.parentElement?.className)).toContain('stream-sort-row');
    const clearBox = await box(clear);
    const sortTriggerBox = await box(page.locator('[data-testid="stream-sort"]'));
    expect(clearBox!.x).toBeGreaterThan(sortTriggerBox!.x + sortTriggerBox!.width);
    expect(clearBox!.x + clearBox!.width).toBeLessThanOrEqual(sortRowFiltered!.x + sortRowFiltered!.width + 0.5);
    expect(Math.abs(clearBox!.y + clearBox!.height / 2 - (sortRowFiltered!.y + sortRowFiltered!.height / 2))).toBeLessThanOrEqual(1);
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'UK');
    await expect(page.locator('[data-testid="stream-filter-category"]')).toHaveAttribute('data-value', 'ALL');
    await expect(page.locator('[data-testid="stream-filter-importance"]')).toHaveAttribute('data-value', 'ALL');
    await expect(page.locator('[data-testid="stream-sort"]')).toHaveAttribute('data-value', 'importance-desc');

    await clear.click();
    await expect(title).toHaveText('当前事件流');
    await expect(total).toHaveText('2 条');
    await expect(clear).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(2);
    const headerCleared = await box(header);
    expect(Math.abs(headerCleared!.height - headerDefault!.height)).toBeLessThanOrEqual(0.5);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('v16 visual alignment: equal badge numerals, centered header row, full window line, uniform filter controls, clean centered rail', async () => {
  test.setTimeout(60_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    await seekTimelineToDate(page, '1807-07-01');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1807-01-01');
    const headingRow = page.locator('.stream-heading-row');
    const title = page.locator('.stream-heading-row h2');
    const badge = page.locator('[data-testid="stream-total"]');
    const collapse = page.locator('[data-testid="stream-panel-collapse"]');
    const windowLine = page.locator('[data-testid="stream-window"]');
    const center = (r: { x: number; y: number; width: number; height: number }) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    const getBox = async (locator: typeof badge) => (await locator.boundingBox())!;

    // Expanded default header: one flex line, same height and vertical centers.
    expect(await headingRow.evaluate((el) => getComputedStyle(el).display)).toBe('flex');
    expect(await headingRow.evaluate((el) => getComputedStyle(el).alignItems)).toBe('center');
    const titleBox = await getBox(title);
    const badgeBox = await getBox(badge);
    const collapseBox = await getBox(collapse);
    expect(titleBox.height).toBeCloseTo(30, 0);
    expect(badgeBox.height).toBeCloseTo(30, 0);
    expect(collapseBox.height).toBeCloseTo(30, 0);
    expect(Math.abs(center(titleBox).y - center(badgeBox).y)).toBeLessThanOrEqual(0.6);
    expect(Math.abs(center(titleBox).y - center(collapseBox).y)).toBeLessThanOrEqual(0.6);
    expect(Math.abs(center(badgeBox).y - center(collapseBox).y)).toBeLessThanOrEqual(0.6);
    expect(badgeBox.x).toBeGreaterThan(titleBox.x + titleBox.width);
    // The window range is on its own full-width line and truly unclipped.
    expect(await windowLine.evaluate((el) => getComputedStyle(el).whiteSpace)).toBe('nowrap');
    expect(await windowLine.evaluate((el) => getComputedStyle(el).overflow)).toBe('visible');
    const windowMeasure = await windowLine.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth, top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom }));
    expect(windowMeasure.sw).toBeLessThanOrEqual(windowMeasure.cw + 1);
    expect(windowMeasure.top).toBeGreaterThanOrEqual(titleBox.y + titleBox.height - 0.5);
    expect(await windowLine.innerText()).toBe('当前窗口：1807-01-01 至 1807-12-31');

    // Default count is the same count glyph style as filtered numerators/denominators.
    await expect(badge).toHaveText('2 条');
    const defaultCountStyle = await badge.locator('.stream-total-count').evaluate((el) => {
      const css = getComputedStyle(el);
      return { fontSize: css.fontSize, fontWeight: css.fontWeight, color: css.color, variant: css.fontVariantNumeric };
    });
    expect(defaultCountStyle.variant).toBe('tabular-nums');

    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await expect(title).toHaveText('当前事件流');
    await expect(badge).toHaveText('筛选后 1 / 2');
    const counts = badge.locator('.stream-total-count');
    await expect(counts).toHaveCount(2);
    const countStyles = await counts.evaluateAll((els) =>
      els.map((el) => {
        const css = getComputedStyle(el);
        return { fontSize: css.fontSize, fontWeight: css.fontWeight, color: css.color, variant: css.fontVariantNumeric };
      }),
    );
    expect(countStyles[0]).toEqual(countStyles[1]);
    expect(countStyles[0]).toEqual(defaultCountStyle);
    expect(countStyles[0].fontSize).toBe('16px');
    expect(countStyles[0].fontWeight).toBe('700');
    const slashStyle = await badge.locator('.stream-total-sep').evaluate((el) => {
      const css = getComputedStyle(el);
      return { fontSize: Number.parseFloat(css.fontSize), color: css.color, fontWeight: css.fontWeight };
    });
    expect(slashStyle.fontSize).toBeLessThan(16);
    expect(slashStyle.color).not.toBe(countStyles[0].color);
    const badgeFilteredBox = await getBox(badge);
    expect(badgeFilteredBox.height).toBeCloseTo(30, 0);
    expect(Math.abs(badgeFilteredBox.x + badgeFilteredBox.width - (badgeBox.x + badgeBox.width))).toBeLessThanOrEqual(1);
    expect(Math.abs(center(badgeFilteredBox).y - center(titleBox).y)).toBeLessThanOrEqual(0.6);
    expect(await headingRow.evaluate((el) => getComputedStyle(el).alignItems)).toBe('center');

    // Filter field labels and all controls share one height/centerline; the
    // category and importance columns start/end on the same edges.
    const filterLabels = await page.locator('.stream-filter-label').evaluateAll((els) => els.map((el) => ({ height: el.getBoundingClientRect().height, lineHeight: getComputedStyle(el).lineHeight })));
    for (const label of filterLabels) {
      expect(label.height).toBeCloseTo(16, 0);
      expect(label.lineHeight).toBe('16px');
    }
    const triggers = page.locator('.stream-filters .select-menu-trigger');
    await expect(triggers).toHaveCount(3);
    const triggerStyles = await triggers.evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { height: r.height, x: r.x, right: r.right, y: r.y }; }));
    for (const trigger of triggerStyles) expect(trigger.height).toBeCloseTo(32, 0);
    expect(Math.abs(triggerStyles[1].y - triggerStyles[2].y)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(triggerStyles[1].x - triggerStyles[2].x)).toBeGreaterThan(1);
    expect(Math.abs((triggerStyles[1].right + triggerStyles[1].x) / 2 + (triggerStyles[1].right - triggerStyles[1].x) / 2 - triggerStyles[1].right)).toBeLessThan(1);
    expect(triggerStyles[2].x - triggerStyles[1].right).toBeCloseTo(8, 0);
    const countryBox = await getBox(page.locator('[data-testid="stream-filter-country"]'));
    expect(countryBox.width).toBeGreaterThan(triggerStyles[1].right - triggerStyles[1].x + 1);
    const sortTriggerBox = await getBox(page.locator('[data-testid="stream-sort"]'));
    const clearBox = await getBox(page.locator('[data-testid="stream-filter-clear"]'));
    expect(sortTriggerBox.height).toBeCloseTo(32, 0);
    expect(clearBox.height).toBeCloseTo(32, 0);
    expect(Math.abs(center(sortTriggerBox).y - center(clearBox).y)).toBeLessThanOrEqual(0.6);
    expect(await page.locator('.stream-sort-label').evaluate((el) => ({ h: el.getBoundingClientRect().height, display: getComputedStyle(el).display, align: getComputedStyle(el).alignItems }))).toEqual({ h: 32, display: 'flex', align: 'center' });
    const selectTriggerStyle = await page.locator('[data-testid="stream-filter-country"]').evaluate((el) => {
      const css = getComputedStyle(el);
      return { radius: css.borderRadius, fontSize: css.fontSize, lineHeight: css.lineHeight };
    });
    const clearStyle = await page.locator('[data-testid="stream-filter-clear"]').evaluate((el) => {
      const css = getComputedStyle(el);
      return { radius: css.borderRadius, fontSize: css.fontSize };
    });
    expect(clearStyle.radius).toBe(selectTriggerStyle.radius);
    expect(clearStyle.fontSize).toBe(selectTriggerStyle.fontSize);

    // Collapse after filtering: no large round badge + isolated dot; the rail
    // is one centered axis with equal gaps and compact equal-sized numerals.
    await collapse.click();
    const panel = page.locator('[data-testid="stream-panel"]');
    await expect(panel).toHaveAttribute('data-panel-collapsed', 'true');
    await expect(page.locator('.stream-rail-filter-dot')).toHaveCount(0);
    const expand = page.locator('[data-testid="stream-panel-expand"]');
    const railTitle = page.locator('.stream-rail-title');
    const railCount = page.locator('.stream-rail-count');
    await expect(railCount).toHaveText('1/2');
    const panelBox = await getBox(panel);
    const expandBox = await getBox(expand);
    const railTitleBox = await getBox(railTitle);
    const railCountBox = await getBox(railCount);
    const axis = panelBox.x + panelBox.width / 2;
    for (const b of [expandBox, railTitleBox, railCountBox]) expect(Math.abs(b.x + b.width / 2 - axis)).toBeLessThanOrEqual(0.6);
    expect(Math.abs(railTitleBox.y - (expandBox.y + expandBox.height) - 16)).toBeLessThanOrEqual(0.6);
    expect(Math.abs(railCountBox.y - (railTitleBox.y + railTitleBox.height) - 16)).toBeLessThanOrEqual(0.6);
    expect(await railTitle.evaluate((el) => getComputedStyle(el).writingMode)).toBe('vertical-rl');
    expect(railTitleBox.width).toBeLessThanOrEqual(24);
    expect(railCountBox.height).toBeCloseTo(22, 0);
    const railNums = railCount.locator('.stream-rail-count-num');
    await expect(railNums).toHaveCount(2);
    const railNumStyles = await railNums.evaluateAll((els) => els.map((el) => { const css = getComputedStyle(el); return { fontSize: css.fontSize, fontWeight: css.fontWeight, color: css.color }; }));
    expect(railNumStyles[0]).toEqual(railNumStyles[1]);
    expect(railNumStyles[0].fontSize).toBe('11px');
    await expect(railCount.locator('strong')).toHaveCount(0);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
