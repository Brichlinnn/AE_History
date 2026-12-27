import { expect, test, type Page } from '@playwright/test';
import { chooseSelectOption, closeAtlas, launchAtlas } from './atlasApp';

async function timelineState(page: Page) {
  return page.evaluate(() => {
    const text = (selector: string) => document.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    const dock = document.querySelector<HTMLElement>('.timeline-dock');
    const root = document.querySelector('[data-testid="app-root"]');
    const stage = document.querySelector('[data-testid="map-stage"]');
    return {
      window: text('[data-testid="stream-window"]'),
      anchorLabel: text('[data-testid="current-anchor"]'),
      anchorDate: text('[data-testid="current-anchor-date"]'),
      yearBadge: text('[data-testid="current-year"]'),
      hint: text('[data-testid="timeline-window-hint"]'),
      speedUnit: text('[data-testid="speed-unit"]'),
      granularity: dock?.dataset.granularity ?? '',
      playbackMode: root?.getAttribute('data-playback-mode') ?? '',
      phase: root?.getAttribute('data-auto-focus-phase') ?? '',
      handled: root?.getAttribute('data-handled-event-count') ?? '',
      lastFocused: root?.getAttribute('data-last-focused-event') ?? '',
      focusGroups: root?.getAttribute('data-auto-focus-group-ids') ?? '',
      mapCenter: stage?.getAttribute('data-map-center') ?? '',
      mapZoom: stage?.getAttribute('data-map-zoom') ?? '',
      interactionLocked: stage?.getAttribute('data-map-interaction-locked') ?? '',
    };
  });
}

async function fillSearch(page: Page, query: string) {
  const search = page.locator('[data-testid="search-input"]');
  await search.click();
  await search.fill(query);
  return search;
}

test('v20 unified global search recognizes date formats with top suggestion, successes, clamped boundaries and invalid feedback', async () => {
  test.setTimeout(90_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const search = page.locator('[data-testid="search-input"]');
    const jump = page.locator('[data-testid="search-date-jump"]');
    const toast = page.locator('[data-testid="search-jump-toast"]');
    await expect(search).toHaveAttribute('placeholder', '搜索地点/事件，或输入年份/日期（1776 / 1776-07-04）');
    await expect(search).toHaveAttribute('aria-label', /年份日期跳转/);

    // `/` still focuses the one global search box; typed WASD is text and owns
    // no map/timeline shortcut while the input has focus.
    await page.keyboard.press('/');
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('data-testid'))).toBe('search-input');
    const beforeTyping = await timelineState(page);
    await page.keyboard.type('wasd');
    await expect(search).toHaveValue('wasd');
    const afterTyping = await timelineState(page);
    expect(afterTyping.playbackMode).toBe(beforeTyping.playbackMode);
    expect(afterTyping.anchorDate).toBe(beforeTyping.anchorDate);
    expect(afterTyping.mapCenter).toBe(beforeTyping.mapCenter);
    expect(afterTyping.mapZoom).toBe(beforeTyping.mapZoom);
    await search.fill('1776');
    await expect(jump).toBeVisible();
    await expect(jump).toContainText('跳转到 1776 年');
    await expect(jump).toContainText('年粒度 · 自然年视窗');
    await expect(jump).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.search-popover .search-group').first()).toContainText('时间跳转');
    await expect(page.locator('.search-popover [role="option"]').first()).toHaveAttribute('data-testid', 'search-date-jump');
    // Esc dismisses suggestions without jumping or changing time.
    await search.press('Escape');
    await expect(page.locator('.search-popover')).toHaveCount(0);
    expect((await timelineState(page)).anchorDate).toBe(beforeTyping.anchorDate);

    await fillSearch(page, '1776');
    await expect(jump).toHaveText(/跳转到 1776 年/);
    await search.press('Enter');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(page.locator('[data-testid="play-toggle"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(toast).toHaveText('已跳转到 1776 年');
    let state = await timelineState(page);
    expect(state).toMatchObject({
      granularity: 'year',
      anchorDate: '1776-01-01',
      anchorLabel: '1776年',
      yearBadge: '1776',
      window: '当前窗口：1776-01-01 至 1776-12-31',
      hint: '年粒度 · 自然年视窗',
      speedUnit: '年/秒',
      playbackMode: 'userPaused',
    });

    await fillSearch(page, '1776-07');
    await expect(jump).toContainText('跳转到 1776 年 7 月');
    await expect(jump).toContainText('月粒度 · 自然月视窗');
    await search.press('Enter');
    await expect(toast).toHaveText('已跳转到 1776 年 7 月');
    state = await timelineState(page);
    expect(state).toMatchObject({
      granularity: 'month',
      anchorDate: '1776-07-01',
      anchorLabel: '1776年7月',
      yearBadge: '1776年7月',
      window: '当前窗口：1776-07-01 至 1776-07-31',
      hint: '月粒度 · 自然月视窗',
      speedUnit: '月/秒',
      playbackMode: 'userPaused',
    });
    await expect(page.locator('[data-testid="granularity-month"]')).toHaveAttribute('aria-pressed', 'true');

    await fillSearch(page, '1776-07-04');
    await expect(jump).toContainText('跳转到 1776-07-04');
    await expect(jump).toContainText('日粒度 · 单日视窗');
    await search.press('Enter');
    await expect(toast).toHaveText('已跳转到 1776-07-04');
    state = await timelineState(page);
    expect(state).toMatchObject({
      granularity: 'day',
      anchorDate: '1776-07-04',
      anchorLabel: '1776年7月4日',
      yearBadge: '1776年7月4日',
      window: '当前窗口：1776-07-04 至 1776-07-04',
      hint: '日粒度 · 单日视窗',
      speedUnit: '日/秒',
      playbackMode: 'userPaused',
    });
    await expect(page.locator('[data-testid="granularity-day"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-testid="stream-total"]')).toHaveText('1 条');
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('United States Declaration of Independence adopted');
    await expect(page.locator('.epoch-year')).toHaveText('1776');
    await expect(page.locator('.epoch-meta')).toContainText('7月4日');
    await expect(page.locator('.epoch-meta')).toContainText('1 个事件标记');
    await expect(page.locator('[data-testid="key-place-philadelphia"]')).toHaveAttribute('data-window-event-ids', /declaration-independence/);

    // Chinese forms jump by suggestion click (not only Enter).
    await fillSearch(page, '1776年7月');
    await expect(jump).toContainText('跳转到 1776 年 7 月');
    await jump.click();
    await expect(toast).toHaveText('已跳转到 1776 年 7 月');
    expect((await timelineState(page)).anchorDate).toBe('1776-07-01');
    expect((await timelineState(page)).granularity).toBe('month');
    await fillSearch(page, '1776年7月4日');
    await expect(jump).toContainText('跳转到 1776-07-04');
    await search.press('Enter');
    expect((await timelineState(page)).anchorDate).toBe('1776-07-04');
    expect((await timelineState(page)).granularity).toBe('day');
    await fillSearch(page, '1776年');
    await expect(jump).toContainText('跳转到 1776 年');
    await search.press('Enter');
    expect((await timelineState(page)).anchorDate).toBe('1776-01-01');
    expect((await timelineState(page)).granularity).toBe('year');

    // Pure out-of-range dates show a warning and clamp to the nearest
    // boundary with the same precision.
    await fillSearch(page, '1599');
    await expect(jump).toContainText('超出范围');
    await expect(jump).toContainText('跳转到 1600 年');
    await search.press('Enter');
    await expect(toast).toHaveText('已跳转到 1600 年');
    state = await timelineState(page);
    expect(state).toMatchObject({ granularity: 'year', anchorDate: '1600-01-01', window: '当前窗口：1600-01-01 至 1600-12-31', playbackMode: 'userPaused' });
    await fillSearch(page, '2026-02');
    await expect(jump).toContainText('超出范围');
    await expect(jump).toContainText('跳转到 2025 年 12 月');
    await search.press('Enter');
    await expect(toast).toHaveText('已跳转到 2025 年 12 月');
    state = await timelineState(page);
    expect(state).toMatchObject({ granularity: 'month', anchorDate: '2025-12-31', window: '当前窗口：2025-12-01 至 2025-12-31', playbackMode: 'userPaused' });

    // Invalid calendar dates stay in place and explain why there is no option.
    const beforeInvalid = await timelineState(page);
    await fillSearch(page, '1776-02-30');
    await expect(page.locator('[data-testid="search-date-feedback"]')).toContainText('无法按日期跳转');
    await expect(page.locator('[data-testid="search-date-feedback"]')).toContainText('日期无效');
    await expect(jump).toHaveCount(0);
    await search.press('Enter');
    expect((await timelineState(page)).anchorDate).toBe(beforeInvalid.anchorDate);
    await fillSearch(page, '1776-13');
    await expect(page.locator('[data-testid="search-date-feedback"]')).toContainText('月份无效');
    await expect(jump).toHaveCount(0);
    await expect(page.locator('[data-testid="search-date-feedback"]')).toContainText('1776年 / 1776年7月 / 1776年7月4日');

    // A pure date suggestion stays pinned above ordinary title hits, and
    // ArrowUp/ArrowDown navigate across both without changing the clock.
    const anchorBeforeTips = (await timelineState(page)).anchorDate;
    await fillSearch(page, '1807');
    await expect(jump).toContainText('跳转到 1807 年');
    await expect(jump).toHaveAttribute('aria-selected', 'true');
    const titleHit = page.locator('[data-testid="search-result-event-uk-slave-trade-act-1807"]');
    await expect(titleHit).toBeVisible();
    expect(await jump.evaluate((element) => element.compareDocumentPosition(document.querySelector('[data-testid="search-result-event-uk-slave-trade-act-1807"]')!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
    await search.press('ArrowDown');
    await expect(jump).toHaveAttribute('aria-selected', 'false');
    await expect(titleHit).toHaveAttribute('aria-selected', 'true');
    expect((await timelineState(page)).anchorDate).toBe(anchorBeforeTips);
    await search.press('ArrowUp');
    await expect(jump).toHaveAttribute('aria-selected', 'true');
    await search.press('Enter');
    await expect(toast).toHaveText('已跳转到 1807 年');
    expect(await timelineState(page)).toMatchObject({ granularity: 'year', anchorDate: '1807-01-01', window: '当前窗口：1807-01-01 至 1807-12-31', playbackMode: 'userPaused' });
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('v20 date jump immediately cancels active auto-focus flight/emphasis, locks userPaused, clears selection and aligns day window/list/map; play can resume explicitly', async () => {
  test.setTimeout(90_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const stage = page.locator('[data-testid="map-stage"]');
    const play = page.locator('[data-testid="play-toggle"]');
    const search = page.locator('[data-testid="search-input"]');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 3_000 });
    await expect(root).toHaveAttribute('data-playback-mode', 'autoFocusPaused');
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'true');
    await expect(page.locator('[data-testid="detail-panel"]')).toBeVisible();
    await expect(play).toHaveAttribute('aria-pressed', 'false');

    await search.fill('1776-07-04');
    await expect(page.locator('[data-testid="search-date-jump"]')).toContainText('跳转到 1776-07-04');
    await search.press('Enter');
    await expect(page.locator('[data-testid="search-jump-toast"]')).toHaveText('已跳转到 1776-07-04');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(root).toHaveAttribute('data-last-focused-event', '');
    await expect(root).toHaveAttribute('data-handled-event-count', '0');
    await expect(root).toHaveAttribute('data-auto-focus-group-ids', '');
    await expect(play).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    await expect(stage).toHaveAttribute('data-map-interaction-locked', 'false');
    await expect(page.locator('.is-focus-flash')).toHaveCount(0);
    const first = await timelineState(page);
    expect(first).toMatchObject({
      granularity: 'day',
      anchorDate: '1776-07-04',
      window: '当前窗口：1776-07-04 至 1776-07-04',
      phase: 'idle',
      playbackMode: 'userPaused',
      handled: '0',
      lastFocused: '',
      focusGroups: '',
      interactionLocked: 'false',
    });
    // The prior flight is stopped, and it stays stopped well beyond the
    // auto-focus dwell (no auto resume, no residual camera motion).
    await page.waitForTimeout(1300);
    const later = await timelineState(page);
    expect(later.mapCenter).toBe(first.mapCenter);
    expect(later.mapZoom).toBe(first.mapZoom);
    expect(later.playbackMode).toBe('userPaused');
    expect(later.phase).toBe('idle');
    await expect(page.locator('[data-testid="play-toggle"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-testid="stream-total"]')).toHaveText('1 条');
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('United States Declaration of Independence adopted');
    await expect(page.locator('.epoch-year')).toHaveText('1776');
    await expect(page.locator('.epoch-meta')).toContainText('7月4日');
    await expect(page.locator('.epoch-meta')).toContainText('1 个事件标记');
    await expect(page.locator('[data-testid="key-place-philadelphia"]')).toHaveAttribute('data-window-event-ids', /declaration-independence/);
    await expect(page.locator('[data-testid="place-count-philadelphia"]')).toHaveText('1');
    // An explicit Space resumes playback from this date; pause again so no
    // unrelated auto-focus timing can affect cleanup.
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'playing', { timeout: 1_500 });
    await expect(play).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('v20 date jump preserves filters and uses existing filtered-empty state; mixed text keeps text search semantics', async () => {
  test.setTimeout(90_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const search = page.locator('[data-testid="search-input"]');
    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'UK');
    await fillSearch(page, '1776-07');
    await expect(page.locator('[data-testid="search-date-jump"]')).toContainText('跳转到 1776 年 7 月');
    await search.press('Enter');
    await expect(page.locator('[data-testid="search-jump-toast"]')).toHaveText('已跳转到 1776 年 7 月');
    await expect(page.locator('[data-testid="search-jump-toast"]')).toHaveCount(0, { timeout: 5_000 });
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1776-07-01');
    await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText('当前窗口：1776-07-01 至 1776-07-31');
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'UK');
    await expect(page.locator('[data-testid="stream-total"]')).toHaveText('筛选后 0 / 1');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-filter-empty"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-filter-clear-empty"]')).toBeVisible();
    await page.locator('[data-testid="stream-filter-clear-empty"]').click();
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'ALL');
    await expect(page.locator('[data-testid="stream-total"]')).toHaveText('1 条');
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('United States Declaration of Independence adopted');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1776-07-01');

    // Extra words after a year are text search; typing must not jump the clock.
    await fillSearch(page, '1807 Slave');
    await expect(page.locator('[data-testid="search-date-jump"]')).toHaveCount(0);
    await expect(page.locator('.search-popover')).toBeVisible();
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1776-07-01');
    await search.fill('Slave Trade Act 1807');
    const eventResult = page.locator('[data-testid="search-result-event-uk-slave-trade-act-1807"]');
    await expect(eventResult).toBeVisible();
    await eventResult.click();
    await expect(eventResult).toHaveCount(0);
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Slave Trade Act 1807 receives royal assent');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1807-03-25');
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'ALL');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);

    await fillSearch(page, '1776 Independence');
    await expect(page.locator('[data-testid="search-date-jump"]')).toHaveCount(0);
    await expect(page.locator('.search-popover')).toBeVisible();
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1807-03-25');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
