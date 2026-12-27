import { expect, test, type Locator, type Page } from '@playwright/test';
import { dateToDayIndex } from '../../src/lib/time';
import { chooseSelectOption, closeAtlas, launchAtlas } from './atlasApp';

async function seekDate(page: Page, date: string): Promise<void> {
  await page.locator('[data-testid="timeline-slider"]').evaluate((element, value) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(element, String(value));
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }, dateToDayIndex(date));
  await page.waitForTimeout(260);
}

async function cssOf(locator: Locator) {
  return locator.evaluate((el) => {
    const css = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      fontSize: Number.parseFloat(css.fontSize),
      lineHeight: Number.parseFloat(css.lineHeight),
      fontWeight: Number(css.fontWeight),
      color: css.color,
      height: rect.height,
      width: rect.width,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    };
  });
}

function expectInRange(value: number, min: number, max: number, label: string): void {
  expect(value + 1e-6, label).toBeGreaterThanOrEqual(min);
  expect(value - 1e-6, label).toBeLessThanOrEqual(max);
}

test('v18 readable left-panel scale at 334 and 300: larger type, uniform 38px controls, no clipping/overlap; rail centered and persistence intact', async () => {
  test.setTimeout(90_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    await seekDate(page, '1807-07-01');
    await expect(page.locator('[data-testid="current-anchor-date"]')).toHaveText('1807-01-01');
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(2);
    const h2 = page.locator('.stream-heading-row h2');
    const eyebrow = page.locator('.stream-panel .eyebrow');
    const countNum = page.locator('[data-testid="stream-total"] .stream-total-count').first();
    const badge = page.locator('[data-testid="stream-total"]');
    const collapse = page.locator('[data-testid="stream-panel-collapse"]');
    const windowLine = page.locator('[data-testid="stream-window"]');
    const en = page.locator('.stream-card-en').first();
    const zh = page.locator('.stream-card-zh').first();
    const chip = page.locator('.stream-card .country-chip').first();
    const chipCode = page.locator('.stream-card .country-code').first();
    const meta = page.locator('.stream-card-meta').first();
    const date = page.locator('.stream-card .meta-date').first();
    const importance = page.locator('.stream-card .stream-importance-num').first();
    expectInRange((await cssOf(eyebrow)).fontSize, 11, 12, 'eyebrow');
    expectInRange((await cssOf(h2)).fontSize, 18, 20, 'main title');
    expectInRange((await cssOf(h2)).lineHeight / (await cssOf(h2)).fontSize, 1.35, 1.5, 'main title line-height');
    expectInRange((await cssOf(countNum)).fontSize, 13, 14, 'badge numeral');
    expectInRange((await cssOf(windowLine)).fontSize, 12, 13, 'window line');
    expectInRange((await cssOf(windowLine)).lineHeight / (await cssOf(windowLine)).fontSize, 1.35, 1.5, 'window line-height');
    expectInRange((await cssOf(en)).fontSize, 16, 17, 'event English title');
    expectInRange((await cssOf(zh)).fontSize, 14, 15, 'event Chinese subtitle');
    expectInRange((await cssOf(zh)).lineHeight / (await cssOf(zh)).fontSize, 1.4, 1.55, 'subtitle line-height');
    expectInRange((await cssOf(chip)).fontSize, 12, 13, 'polity chip');
    expectInRange((await cssOf(chipCode)).fontSize, 12, 13, 'polity code');
    expectInRange((await cssOf(meta)).fontSize, 12, 13, 'metadata');
    expectInRange((await cssOf(date)).fontSize, 12, 13, 'meta date');
    expectInRange((await cssOf(importance)).fontSize, 12, 13, 'importance number');
    const filterLabels = page.locator('.stream-filter-label, .stream-sort-label');
    for (const label of await filterLabels.all()) {
      expectInRange((await cssOf(label)).fontSize, 12, 13, 'filter label');
    }
    const sortLabelMetrics = await page.locator('.stream-sort-label').evaluate((el) => ({
      whiteSpace: getComputedStyle(el).whiteSpace,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      height: el.getBoundingClientRect().height,
    }));
    expect(sortLabelMetrics.whiteSpace).toBe('nowrap');
    expect(sortLabelMetrics.scrollWidth).toBeLessThanOrEqual(sortLabelMetrics.clientWidth + 1);
    expect(sortLabelMetrics.height).toBeCloseTo(38, 0);
    const triggers = page.locator('.stream-filters .select-menu-trigger, [data-testid="stream-sort"]');
    for (const trigger of await triggers.all()) {
      const style = await cssOf(trigger);
      expectInRange(style.fontSize, 13, 14, 'filter control font');
      expectInRange(style.height, 36, 40, 'filter control height');
    }
    expect((await cssOf(h2)).height).toBeCloseTo(32, 0);
    expect((await cssOf(badge)).height).toBeCloseTo(32, 0);
    expect((await cssOf(collapse)).height).toBeCloseTo(32, 0);

    // Default 334: header fits and cards stay inside the scrolling list.
    const layout334 = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('.stream-heading-row h2, [data-testid="stream-total"], [data-testid="stream-panel-collapse"]')].map((el) => el.getBoundingClientRect());
      const p = document.querySelector('[data-testid="stream-panel"]')!;
      const cards = [...document.querySelectorAll('.stream-card')].map((card) => {
        const cr = card.getBoundingClientRect();
        const bad = [...card.querySelectorAll('*')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > cr.right + 0.6 || r.left < cr.left - 0.6);
        }).map((el) => `${el.className?.toString().slice(0, 40)}`);
        return { sw: card.scrollWidth, cw: card.clientWidth, sh: card.scrollHeight, ch: card.clientHeight, bad };
      });
      return { boxes: boxes.map((r) => ({ x: r.x, y: r.y, right: r.right, bottom: r.bottom, height: r.height })), panelSW: p.scrollWidth, panelCW: p.clientWidth, cards, listH: document.querySelector('[data-testid="stream-scroll"]')?.clientHeight };
    });
    expect(layout334.panelSW).toBeLessThanOrEqual(layout334.panelCW + 1);
    for (let i = 0; i < 3; i += 1) {
      for (let j = i + 1; j < 3; j += 1) {
        const a = layout334.boxes[i];
        const b = layout334.boxes[j];
        expect(a.right).toBeLessThanOrEqual(b.x + 0.5);
        expect(Math.abs((a.y + a.bottom) / 2 - (b.y + b.bottom) / 2)).toBeLessThanOrEqual(0.6);
      }
    }
    for (const card of layout334.cards) {
      expect(card.sw).toBeLessThanOrEqual(card.cw + 1);
      expect(card.bad).toEqual([]);
    }
    expect(layout334.listH).toBeGreaterThan(300);
    expect((await cssOf(windowLine)).scrollWidth).toBeLessThanOrEqual((await cssOf(windowLine)).clientWidth + 1);

    // Badge numerals stay equal size/weight/color in filtered state; clear and
    // sort controls grow to 38px uniformly.
    await chooseSelectOption(page, 'stream-filter-country', 'UK');
    await expect(page.locator('[data-testid="stream-total"]')).toHaveText('筛选后 1 / 2');
    const countStyles = await page.locator('[data-testid="stream-total"] .stream-total-count').evaluateAll((els) => els.map((el) => { const c = getComputedStyle(el); return [c.fontSize, c.fontWeight, c.color]; }));
    expect(countStyles[0]).toEqual(countStyles[1]);
    expect(countStyles[0][0]).toBe('14px');
    const clear = page.locator('[data-testid="stream-filter-clear"]');
    expectInRange((await cssOf(clear)).fontSize, 13, 14, 'clear font');
    expectInRange((await cssOf(clear)).height, 36, 40, 'clear height');
    expect((await cssOf(clear)).height).toBeCloseTo((await cssOf(page.locator('[data-testid="stream-sort"]'))).height, 0);

    // Legend tray at the larger scale: readable headings/items/states, still
    // bounded without horizontal or vertical overflow; list height is unchanged.
    const listBeforeDock = await page.locator('[data-testid="stream-scroll"]').evaluate((el) => el.clientHeight);
    await page.locator('[data-testid="legend-toggle"]').click();
    const dockPanel = page.locator('[data-testid="map-key-dock-panel"]');
    await dockPanel.waitFor({ state: 'visible' });
    for (const selector of ['.map-key-dock-panel .legend-heading']) {
      for (const el of await page.locator(selector).all()) expectInRange((await cssOf(el)).fontSize, 13, 14, 'legend heading');
    }
    for (const selector of ['.legend-country', '.legend-importance-row', '.legend-place-item', '.legend-hatch-row']) {
      // Country/facts/hatch rows stay at least 12px.
      for (const el of await page.locator(selector).all()) expectInRange((await cssOf(el)).fontSize, 12, 13, selector);
    }
    for (const state of await page.locator('.legend-layer-state').all()) expectInRange((await cssOf(state)).fontSize, 12.5, 13.5, 'layer state');
    for (const row of await page.locator('.legend-layer-toggle').all()) {
      expectInRange((await cssOf(row)).fontSize, 12.5, 13.5, 'layer label');
      expectInRange((await cssOf(row)).height, 29, 32, 'layer row height');
    }
    for (const selector of ['.legend-toggle', '.legend-toggle-meta']) expectInRange((await cssOf(page.locator(selector))).fontSize, 12, 14, selector);
    const dockInfo = await cssOf(dockPanel);
    expect(dockInfo.height).toBeGreaterThan(230);
    expect(dockInfo.height).toBeLessThan(310);
    expect(dockInfo.scrollWidth).toBeLessThanOrEqual(dockInfo.clientWidth + 1);
    expect(dockInfo.scrollHeight).toBeLessThanOrEqual(dockInfo.clientHeight + 1);
    expect(await page.locator('[data-testid="stream-scroll"]').evaluate((el) => el.clientHeight)).toBe(listBeforeDock);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="map-key-dock-panel"]')).toHaveCount(0);

    // Narrowest approved width: no overlap/wrap at 300px, worst-case long sort
    // value is ellipsized only with its full label retained in title.
    const handle = page.locator('[data-testid="stream-resize-handle"]');
    await handle.focus();
    await page.keyboard.press('Home');
    await expect(handle).toHaveAttribute('aria-valuenow', '300');
    await chooseSelectOption(page, 'stream-sort', 'date-asc');
    const sortTrigger = page.locator('[data-testid="stream-sort"]');
    const sortValue = sortTrigger.locator('.select-menu-value');
    const sortInfo = await sortValue.evaluate((el) => {
      const trigger = el.closest('button')!;
      return { text: el.textContent?.trim(), sw: el.scrollWidth, cw: el.clientWidth, title: trigger.getAttribute('title'), triggerW: trigger.getBoundingClientRect().width };
    });
    expect(sortInfo.text).toBe('时间升序（最早在前）');
    if (sortInfo.sw > sortInfo.cw + 1) expect(sortInfo.title).toBe(sortInfo.text);
    for (const [testId, expected] of [
      ['stream-filter-country', '英国 / 英属'],
      ['stream-filter-category', '全部类别'],
      ['stream-filter-importance', '全部重要度'],
    ] as const) {
      const trigger = page.locator(`[data-testid="${testId}"]`);
      const value = trigger.locator('.select-menu-value');
      expect((await value.innerText()).trim()).toBe(expected);
      const info = await value.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
      expect(info.sw, `${testId} fits at 300`).toBeLessThanOrEqual(info.cw + 1);
      expect(await trigger.getAttribute('title')).toBe(expected);
    }
    const geometry300 = await page.evaluate(() => {
      const p = document.querySelector('[data-testid="stream-panel"]')!;
      const pr = p.getBoundingClientRect();
      const headerBoxes = [...document.querySelectorAll('.stream-heading-row h2, [data-testid="stream-total"], [data-testid="stream-panel-collapse"]')].map((el) => el.getBoundingClientRect());
      const clear = document.querySelector('[data-testid="stream-filter-clear"]')!.getBoundingClientRect();
      const sort = document.querySelector('[data-testid="stream-sort"]')!.getBoundingClientRect();
      const sortLabel = document.querySelector('.stream-sort-label')!.getBoundingClientRect();
      const cards = [...document.querySelectorAll('.stream-card')].map((card) => { const r = card.getBoundingClientRect(); const bad = [...card.querySelectorAll('*')].filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && (b.right > r.right + 0.6 || b.left < r.left - 0.6); }).map((el) => String(el.className).slice(0, 40)); return { sw: card.scrollWidth, cw: card.clientWidth, h: r.height, bad }; });
      const triggers = [...document.querySelectorAll('.stream-filters .select-menu-trigger, [data-testid="stream-sort"]')].map((el) => { const r = el.getBoundingClientRect(); return { h: r.height, y: r.y, x: r.x, right: r.right, bottom: r.bottom }; });
      const fieldRows = [...document.querySelectorAll('.stream-filter-field')].map((el) => el.getBoundingClientRect().toJSON());
      return { width: pr.width, panelSW: p.scrollWidth, panelCW: p.clientWidth, headerBoxes: headerBoxes.map((r) => ({ x: r.x, right: r.right, bottom: r.bottom, y: r.y })), clear: clear.toJSON(), sort: sort.toJSON(), sortLabel: sortLabel.toJSON(), cards, triggers, fieldRows, win: (() => { const w = document.querySelector('[data-testid="stream-window"]')!; return { sw: w.scrollWidth, cw: w.clientWidth, h: w.getBoundingClientRect().height }; })() };
    });
    expect(geometry300.width).toBe(300);
    expect(geometry300.panelSW).toBeLessThanOrEqual(geometry300.panelCW + 1);
    for (let i = 0; i < 3; i += 1) {
      const a = geometry300.headerBoxes[i];
      expect(a.right, `header item ${i} inside`).toBeLessThanOrEqual(geometry300.width + 0.5);
      if (i > 0) expect(a.x).toBeGreaterThanOrEqual(geometry300.headerBoxes[i - 1].right + 7.5);
      expect(a.bottom - a.y).toBeCloseTo(32, 0);
    }
    expect(geometry300.win.sw).toBeLessThanOrEqual(geometry300.win.cw + 1);
    expect(geometry300.win.h).toBeGreaterThanOrEqual(18);
    for (const trigger of geometry300.triggers) expectInRange(trigger.h, 36, 40, '300 trigger');
    expect(Math.abs(geometry300.triggers[1].y - geometry300.triggers[2].y)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(geometry300.clear.y - geometry300.sort.y)).toBeLessThanOrEqual(0.5);
    expect(geometry300.clear.right).toBeLessThanOrEqual(geometry300.width + 0.5);
    expect(geometry300.clear.x).toBeGreaterThan(geometry300.sort.right);
    expect(geometry300.clear.height).toBeCloseTo(geometry300.sort.height, 0);
    expect(geometry300.sortLabel.height).toBeCloseTo(geometry300.sort.height, 0);
    expect(geometry300.sortLabel.right).toBeLessThanOrEqual(geometry300.sort.x + 0.5);
    for (const card of geometry300.cards) {
      expect(card.sw).toBeLessThanOrEqual(card.cw + 1);
      expect(card.bad).toEqual([]);
    }
    expect((await cssOf(page.locator('.stream-card-en').first())).fontSize).toBe(17);
    expect((await cssOf(page.locator('.stream-card-zh').first())).fontSize).toBe(14.5);

    // Long affiliation chip at 1998 is still within the card and does not
    // collide with its importance indicator at 300px.
    await seekDate(page, '1998-07-01');
    await expect(page.locator('[data-testid="stream-scroll"]')).toBeVisible();
    const cards1998 = await page.evaluate(() => [...document.querySelectorAll('.stream-card')].map((card) => {
      const cr = card.getBoundingClientRect();
      const chip = card.querySelector('.country-chip')!.getBoundingClientRect();
      const imp = card.querySelector('.stream-importance')!.getBoundingClientRect();
      const bad = [...card.querySelectorAll('*')].filter((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && (b.right > cr.right + 0.6 || b.left < cr.left - 0.6); }).map((el) => String(el.className).slice(0, 50));
      return { text: chip.textContent, chipRight: chip.right, impLeft: imp.left, sw: card.scrollWidth, cw: card.clientWidth, h: cr.height, bad };
    }));
    expect(cards1998.length).toBeGreaterThan(0);
    for (const card of cards1998) {
      expect(card.sw).toBeLessThanOrEqual(card.cw + 1);
      expect(card.bad).toEqual([]);
      expect(card.chipRight).toBeLessThanOrEqual(card.impLeft + 0.6);
    }

    // Collapsed rail stays centered after the typography scale-up and fits.
    await page.locator('[data-testid="stream-panel-collapse"]').click();
    const rail = page.locator('[data-testid="stream-panel"]');
    await expect(rail).toHaveAttribute('data-panel-collapsed', 'true');
    const railInfo = await page.evaluate(() => {
      const p = document.querySelector('[data-testid="stream-panel"]')!;
      const pr = p.getBoundingClientRect();
      const box = (sel: string) => { const r = document.querySelector(sel)!.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, cx: r.x + r.width / 2, w: r.width, h: r.height }; };
      return { panel: { cx: pr.x + pr.width / 2, w: pr.width, sw: p.scrollWidth, cw: p.clientWidth }, expand: box('[data-testid="stream-panel-expand"]'), title: box('.stream-rail-title'), count: box('.stream-rail-count') };
    });
    expect(railInfo.panel.w).toBe(48);
    expect(railInfo.panel.sw).toBeLessThanOrEqual(railInfo.panel.cw + 1);
    for (const b of [railInfo.expand, railInfo.title, railInfo.count]) expect(Math.abs(b.cx - railInfo.panel.cx)).toBeLessThanOrEqual(0.6);
    expect(railInfo.title.y - railInfo.expand.bottom).toBeCloseTo(16, 0);
    expect(railInfo.count.y - railInfo.title.bottom).toBeCloseTo(16, 0);
    expectInRange((await cssOf(page.locator('.stream-rail-title'))).fontSize, 12.5, 13.5, 'rail title');
    for (const num of await page.locator('.stream-rail-count-num').all()) expectInRange((await cssOf(num)).fontSize, 12, 13, 'rail count');
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});
