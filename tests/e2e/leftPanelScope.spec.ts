import { expect, test, type Page } from '@playwright/test';
import { dateToDayIndex } from '../../src/lib/time';
import { chooseSelectOption, closeAtlas, currentWindowText, launchAtlas, waitForAtlasReady } from './atlasApp';

async function seekTimelineToDate(page: Page, date: string): Promise<void> {
  await page.locator('[data-testid="timeline-slider"]').evaluate((element, nextValue) => {
    const input = element as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(input, String(nextValue));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, dateToDayIndex(date));
}

async function visibleEventIds(page: Page): Promise<string[]> {
  return page.locator('[data-testid="stream-item"]').evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('data-event-id') ?? ''),
  );
}

test('stage2 scope: UK filter drives list, badges, map markers, adjacency and autofocus; changing filters locks playback', async () => {
  test.setTimeout(60_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const total = page.locator('[data-testid="stream-total"]');
    await page.locator('[data-testid="preset-1776"]').click();
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(5);
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 5 条事件');
    await expect(page.locator('.epoch-plaque')).toContainText('5 个事件标记');
    await expect(page.locator('[data-testid="key-place-philadelphia"]')).toHaveAttribute('data-window-event-count', '2');

    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await expect(page.locator('h2').first()).toHaveText('当前事件流');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 5 条事件，筛选后 1 条');
    await expect(total).toHaveText('筛选后 1 / 5');
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'UK');
    await expect(page.locator('[data-testid="stream-filter-clear"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('The Wealth of Nations published');
    await expect(page.locator('.epoch-plaque')).toContainText('1 个事件标记');
    await expect(page.locator('[data-testid="key-place-philadelphia"]')).toHaveAttribute('data-window-event-count', '0');
    await expect(page.locator('[data-testid="key-place-london"]')).toHaveAttribute('data-window-event-count', '1');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');

    // Adjacent navigation is scoped as well: before 1776 the closest UK event
    // is the 1773 Tea Act, and the next one from January is Adam Smith in March.
    await page.locator('[data-testid="next-event"]').click();
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1776-03-09');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('The Wealth of Nations published');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    await page.locator('[data-testid="preset-1776"]').click();
    await page.locator('[data-testid="prev-event"]').click();
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1773-05-10');
    await page.keyboard.press('Escape');

    // Restart at Jan 1 with autofocus enabled at slow speed. The US-only
    // Jan 10 and Dec events must be skipped; the first pause is UK Mar 9.
    await page.locator('[data-testid="preset-1776"]').click();
    await page.locator('[data-testid="speed-0.25"]').click();
    await page.locator('[data-testid="play-toggle"]').click();
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 6_000 });
    await expect(root).toHaveAttribute('data-last-focused-event', 'adam-smith-wealth-of-nations');
    await expect(root).toHaveAttribute('data-playback-mode', 'autoFocusPaused');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('The Wealth of Nations published');

    // A pointer click on the play control cancels the lock; an explicit second
    // click resumes. Then a filter change interrupts again into userPaused.
    await page.locator('[data-testid="play-toggle"]').click();
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await page.locator('[data-testid="play-toggle"]').click();
    await expect(root).toHaveAttribute('data-playback-mode', 'playing');
    await chooseSelectOption(page, 'stream-filter-country', 'US');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'idle');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 5 条事件，筛选后 4 条');
    await expect(page.locator('[data-testid="detail-panel"]')).toHaveCount(0);
    const lockedWindow = await currentWindowText(page);
    const lockedAnchor = await page.locator('[data-testid="current-anchor-date"]').innerText();
    await page.waitForTimeout(900);
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    expect(await currentWindowText(page)).toBe(lockedWindow);
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText(lockedAnchor);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('stage2 sort: three modes reorder only the list; default is importance, autoplay/nav stay chronological, reload resets', async () => {
  test.setTimeout(60_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const sort = page.locator('[data-testid="stream-sort"]');
    await page.locator('[data-testid="preset-1776"]').click();
    const defaultOrder = ['common-sense', 'adam-smith-wealth-of-nations', 'declaration-independence', 'battle-long-island', 'battle-trenton'];
    expect(await visibleEventIds(page)).toEqual(defaultOrder);
    await expect(sort).toHaveAttribute('data-value', 'importance-desc');
    await sort.click();
    await expect(page.locator('[data-testid="stream-sort-option-importance-desc"]')).toHaveText('重要度优先');
    await expect(page.locator('[data-testid="stream-sort-option-date-asc"]')).toHaveText('时间升序（最早在前）');
    await expect(page.locator('[data-testid="stream-sort-option-date-desc"]')).toHaveText('时间降序（最新在前）');
    await page.keyboard.press('Escape');
    await expect(sort).toHaveAttribute('aria-expanded', 'false');
    await chooseSelectOption(page, 'stream-sort', 'date-asc');
    expect(await visibleEventIds(page)).toEqual([
      'common-sense',
      'adam-smith-wealth-of-nations',
      'declaration-independence',
      'battle-long-island',
      'battle-trenton',
    ]);
    await chooseSelectOption(page, 'stream-sort', 'date-desc');
    expect(await visibleEventIds(page)).toEqual([
      'battle-trenton',
      'battle-long-island',
      'declaration-independence',
      'adam-smith-wealth-of-nations',
      'common-sense',
    ]);
    await expect(page.locator('[data-testid="stream-total"]')).toHaveAttribute('aria-label', '当前窗口共 5 条事件');
    await expect(page.locator('.epoch-plaque')).toContainText('5 个事件标记');

    // The list now starts with December's Trenton, but "next event" from Jan 1
    // still goes to chronologically nearest Jan 10 (Common Sense).
    await page.locator('[data-testid="next-event"]').click();
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1776-01-10');
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Common Sense is published');
    await page.keyboard.press('Escape');
    await page.locator('[data-testid="preset-1776"]').click();
    await expect(sort).toHaveAttribute('data-value', 'date-desc');

    // Autoplay still pauses on the chronologically first upcoming event, not
    // the first row of the date-desc listing. Changing sort during emphasis
    // must not cancel, pause, or reset the active event.
    await page.locator('[data-testid="speed-0.25"]').click();
    await page.locator('[data-testid="play-toggle"]').click();
    await expect(root).toHaveAttribute('data-auto-focus-phase', 'flying', { timeout: 6_000 });
    await expect(root).toHaveAttribute('data-last-focused-event', 'common-sense');
    await expect(root).toHaveAttribute('data-playback-mode', 'autoFocusPaused');
    await chooseSelectOption(page, 'stream-sort', 'date-asc');
    await expect(root).toHaveAttribute('data-playback-mode', 'autoFocusPaused');
    await expect(root).toHaveAttribute('data-last-focused-event', 'common-sense');
    await expect(root).toHaveAttribute('data-auto-focus-phase', /flying|flashing/);
    await expect(root).toHaveAttribute('data-handled-event-count', '1');
    await page.locator('[data-testid="play-toggle"]').click();
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');

    // Sorting survives filters/clear in the session and is not persisted.
    await chooseSelectOption(page, 'stream-filter-country', 'US');
    await expect(sort).toHaveAttribute('data-value', 'date-asc');
    await page.locator('[data-testid="stream-filter-clear"]').click();
    await expect(sort).toHaveAttribute('data-value', 'date-asc');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAtlasReady(context);
    await expect(page.locator('[data-testid="stream-sort"]')).toHaveAttribute('data-value', 'importance-desc');
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'ALL');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('stage2 OTHER/empty: ALL includes world-background events and raw-window-empty differs from filter-empty', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const total = page.locator('[data-testid="stream-total"]');
    const country = page.locator('[data-testid="stream-filter-country"]');
    await seekTimelineToDate(page, '1741-07-15');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1741-01-01');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('Bering');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 1 条事件');
    await expect(page.locator('.epoch-plaque')).toContainText('1 个事件标记');
    await chooseSelectOption(page, 'stream-filter-country', 'OTHER');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-filter-country"]')).toHaveAttribute('data-value', 'OTHER');
    await expect(total).toHaveText('筛选后 1 / 1');
    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await expect(page.locator('h2').first()).toHaveText('当前事件流');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 1 条事件，筛选后 0 条');
    await expect(total).toHaveText('筛选后 0 / 1');
    await expect(page.locator('[data-testid="stream-filter-empty"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-empty"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="stream-filter-empty"]')).toContainText('此时间窗共 1 条事件');
    await page.locator('[data-testid="stream-filter-clear-empty"]').click();
    await expect(country).toHaveAttribute('data-value', 'ALL');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('Bering');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 1 条事件');

    // 1601 has no raw events. Even with an active filter it must remain the
    // true window-empty state, not blame the filter for an empty year.
    await seekTimelineToDate(page, '1601-07-01');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1601-01-01');
    await expect(page.locator('[data-testid="stream-empty"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-filter-empty"]')).toHaveCount(0);
    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 0 条事件，筛选后 0 条');
    await expect(page.locator('[data-testid="stream-empty"]')).toBeVisible();
    await expect(page.locator('[data-testid="stream-filter-empty"]')).toHaveCount(0);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('stage2 manual search: out-of-scope event still opens with a notice and is pinned without changing filters', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    const root = page.locator('[data-testid="app-root"]');
    const country = page.locator('[data-testid="stream-filter-country"]');
    const total = page.locator('[data-testid="stream-total"]');
    await page.locator('[data-testid="preset-1776"]').click();
    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    const search = page.locator('[data-testid="search-input"]');
    await search.fill('Common Sense is published');
    await page.locator('[data-testid="search-result-event-common-sense"]').click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Common Sense is published');
    await expect(page.locator('[data-testid="event-scope-notice"]')).toBeVisible();
    await expect(page.locator('[data-testid="event-scope-notice"]')).toContainText('不在当前筛选范围');
    await expect(country).toHaveAttribute('data-value', 'UK');
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 5 条事件，筛选后 1 条');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"]')).toContainText('The Wealth of Nations published');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1776-01-10');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    // The temporary pinned target makes the focused Philadelphia marker show
    // one event even though the persistent scope contains no Philadelphia event.
    await expect(page.locator('[data-testid="key-place-philadelphia"]')).toHaveAttribute('data-window-event-count', '1');
    await expect(total).toHaveText('筛选后 1 / 5');
    await expect(page.locator('[data-testid="stream-filter-clear"]')).toBeVisible();

    await page.locator('[data-testid="event-scope-clear-filters"]').click();
    await expect(country).toHaveAttribute('data-value', 'ALL');
    await expect(page.locator('[data-testid="stream-filter-clear"]')).toHaveCount(0);
    await expect(total).toHaveAttribute('aria-label', '当前窗口共 5 条事件');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(5);
    await expect(page.locator('[data-testid="event-scope-notice"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Common Sense is published');
    await expect(root).toHaveAttribute('data-playback-mode', 'userPaused');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('stage2 same-day group: importance/category filters shrink the group to scoped members only', async () => {
  const context = await launchAtlas();
  const { page } = context;
  try {
    await page.locator('[data-testid="granularity-day"]').click();
    await seekTimelineToDate(page, '1863-11-01');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1863-11-01');
    await chooseSelectOption(page, 'stream-filter-category', 'politics');
    await chooseSelectOption(page, 'stream-filter-importance', '5');
    await page.locator('[data-testid="next-event"]').click();
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1863-11-19');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="stream-item"][data-event-id="gettysburg-address"]')).toBeVisible();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Gettysburg Address');
    await expect(page.locator('[data-testid="key-place-gettysburg"]')).toHaveAttribute('data-window-event-count', '1');
    await expect(page.locator('[data-testid="place-count-gettysburg"]')).toHaveText('1');
    await expect(page.locator('[data-testid="stream-total"]')).toHaveAttribute('aria-label', '当前窗口共 2 条事件，筛选后 1 条');
    await page.locator('[data-testid="stream-filter-clear"]').click();
    await expect(page.locator('[data-testid="detail-title-en"]')).toHaveText('Gettysburg Address');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(2);
    await expect(page.locator('[data-testid="key-place-gettysburg"]')).toHaveAttribute('data-window-event-count', '2');
    await expect(page.locator('[data-testid="place-count-gettysburg"]')).toHaveText('2');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
