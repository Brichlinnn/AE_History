import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { APP_ROOT, closeAtlas, launchAtlas } from './atlasApp';

const REPOSITORY_URL = 'https://github.com/Brichlinnn/AE_History';
const ISSUES_URL = `${REPOSITORY_URL}/issues`;
const RELEASES_URL = `${REPOSITORY_URL}/releases`;
const AI_STATEMENT = '数据由 AI 辅助整理与初步校验，尚未逐条替代人工史料核验；历史疆域为示意。如发现史实、日期、来源或边界错误，请通过 GitHub Issues 反馈指正。';

const packageVersion = (JSON.parse(readFileSync(join(APP_ROOT, 'package.json'), 'utf8')) as { version: string }).version;

async function topbarGeometry(page: Page) {
  return page.evaluate(() => {
    const box = (selector: string) => {
      const rect = document.querySelector(selector)!.getBoundingClientRect();
      return { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height, cx: rect.x + rect.width / 2, cy: rect.y + rect.height / 2 };
    };
    return { viewport: window.innerWidth, bar: box('.topbar'), brand: box('.brand'), search: box('.search-box'), actions: box('.topbar-actions'), about: box('[data-testid="about-button"]') };
  });
}

test('v21 topbar and map corner are clean; About/Sources carries version, project links, offline/data/AI/log statements and a responsive scroll', async () => {
  test.setTimeout(90_000);
  const context = await launchAtlas();
  const { page } = context;
  try {
    const originalViewport = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
    await expect(page.locator('.runtime-badge, .source-badge, [data-testid="seed-notice"]')).toHaveCount(0);
    const topbar = page.locator('.topbar');
    const topbarText = (await topbar.innerText()).replace(/\s+/g, ' ');
    expect(topbarText).not.toMatch(/离线运行|演示数据\s*\d|已核验\s*\d/);
    expect((await page.locator('[data-testid="map-stage"]').innerText()).replace(/\s+/g, ' ')).not.toContain('含演示数据，来源待核');
    await expect(page.locator('.topbar-actions > *')).toHaveCount(1);
    await expect(page.locator('[data-testid="about-button"]')).toBeVisible();
    await expect(page.locator('[data-testid="about-button"]')).toContainText('关于与来源');

    const wide = await topbarGeometry(page);
    expect(Math.abs(wide.search.cx - wide.bar.cx)).toBeLessThanOrEqual(1.2);
    expect(Math.abs(wide.search.cx - wide.viewport / 2)).toBeLessThanOrEqual(1.2);
    expect(wide.brand.right).toBeLessThanOrEqual(wide.search.x - 10);
    expect(wide.search.right).toBeLessThanOrEqual(wide.actions.x - 10);
    expect(wide.actions.x + wide.actions.width).toBeLessThanOrEqual(wide.viewport - 16);
    expect(wide.search.height).toBe(40);
    expect(wide.about.height).toBe(32);
    expect(wide.bar.height).toBe(68);

    // The compact layout also keeps the search centred at the app's minimum width.
    await page.setViewportSize({ width: 1180, height: 740 });
    await page.waitForTimeout(180);
    const tight = await topbarGeometry(page);
    expect(Math.abs(tight.search.cx - tight.bar.cx)).toBeLessThanOrEqual(1.2);
    expect(tight.brand.right).toBeLessThanOrEqual(tight.search.x - 8);
    expect(tight.search.right).toBeLessThanOrEqual(tight.actions.x - 8);
    expect(tight.actions.right).toBeLessThanOrEqual(1180);
    await page.setViewportSize(originalViewport);
    await page.waitForTimeout(160);

    await page.locator('[data-testid="about-button"]').click();
    const dialog = page.locator('[data-testid="about-dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('#about-title')).toHaveText('关于与来源');
    await expect(page.locator('[data-testid="about-version"]')).toHaveText(`v${packageVersion.replace(/^v/, '')}`);
    const text = (await dialog.innerText()).replace(/\s+/g, ' ');
    for (const expected of [
      '软件与版本',
      '英美历史地图（1600–2025）',
      '版本：',
      '仓库',
      '反馈与纠错',
      '发布页',
      REPOSITORY_URL,
      ISSUES_URL,
      RELEASES_URL,
      '离线运行说明',
      '应用、地图底图、历史疆域、事件与地点数据均内置，不请求在线瓦片、在线 API 或在线字体',
      '外部链接仅在用户点击时调用系统默认浏览器打开，不在应用内加载在线页面',
      '数据状态与免责声明',
      '当前为演示 / 学习数据，事件来源待逐条人工核验',
      'seed = 演示 / 待核',
      'verified = 已核验',
      '历史疆域：为简化示意，非精确边界；斜线纹理为未细分陆地 / 属地兜底示意',
      'Natural Earth 1:50m（Public Domain）',
      '事件来源：以 Wikipedia 条目及公开档案外链为主',
      'AI 辅助整理声明与反馈',
      AI_STATEMENT,
      '该日志仅用于排查启动 / 运行问题，不是事件来源',
      context.userDataDir,
      context.logPath,
    ]) {
      expect(text, expected).toContain(expected);
    }
    expect(text).toMatch(/默认日志位置：\s*%APPDATA%\\AngloAmericanHistoryAtlas\\logs\\main\.log/);
    expect(text).not.toContain('目前为空种子');
    expect(text).not.toContain('1:110m');
    expect(text).not.toContain('由 AI 审核保证准确');
    expect((await page.locator('[data-testid="about-ai-statement"]').innerText()).replace(/\s+/g, ' ').trim()).toBe(AI_STATEMENT);
    for (const [testId, href] of [
      ['about-repo-link', REPOSITORY_URL],
      ['about-issues-link', ISSUES_URL],
      ['about-releases-link', RELEASES_URL],
    ]) {
      await expect(page.locator(`[data-testid="${testId}"]`)).toHaveAttribute('href', href);
    }
    await expect(page.locator('[data-testid="background-magna-carta"]')).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Magna_Carta');

    const scrollInfo = await page.locator('.about-scroll').evaluate((el) => ({ overflowY: getComputedStyle(el).overflowY, sh: el.scrollHeight, ch: el.clientHeight }));
    expect(scrollInfo.overflowY).toBe('auto');
    expect(scrollInfo.sh).toBeGreaterThan(scrollInfo.ch);
    const wideDialog = await dialog.boundingBox();
    expect(wideDialog!.x).toBeGreaterThanOrEqual(0);
    expect(wideDialog!.y).toBeGreaterThanOrEqual(0);
    expect(wideDialog!.x + wideDialog!.width).toBeLessThanOrEqual(originalViewport.width + 0.6);
    expect(wideDialog!.y + wideDialog!.height).toBeLessThanOrEqual(originalViewport.height + 0.6);

    await page.setViewportSize({ width: 720, height: 540 });
    await page.waitForTimeout(220);
    const small = await page.evaluate(() => {
      const d = document.querySelector('[data-testid="about-dialog"]')!.getBoundingClientRect();
      const sc = document.querySelector('.about-scroll')!;
      const backdrop = document.querySelector('.modal-backdrop')!;
      return { d: { x: d.x, y: d.y, right: d.right, bottom: d.bottom, width: d.width, height: d.height }, sh: sc.scrollHeight, ch: sc.clientHeight, sw: sc.scrollWidth, cw: sc.clientWidth, bodySW: document.body.scrollWidth, bodyCW: document.body.clientWidth, backdropSW: backdrop.scrollWidth, backdropCW: backdrop.clientWidth };
    });
    expect(small.d.x).toBeGreaterThanOrEqual(0);
    expect(small.d.y).toBeGreaterThanOrEqual(0);
    expect(small.d.right).toBeLessThanOrEqual(720.5);
    expect(small.d.bottom).toBeLessThanOrEqual(540.5);
    expect(small.sh).toBeGreaterThan(small.ch);
    expect(small.sw).toBeLessThanOrEqual(small.cw + 1);
    expect(small.bodySW).toBeLessThanOrEqual(small.bodyCW + 1);
    expect(small.backdropSW).toBeLessThanOrEqual(small.backdropCW + 1);
    await page.locator('.about-scroll').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(page.locator('[data-testid="about-runtime"]')).toBeVisible();
    await expect(page.locator('[data-testid="about-log-path"]')).toContainText('logs');
    await page.setViewportSize(originalViewport);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('v21 repository, Issues and Releases links open only through the Electron external-link bridge and never load in-app network content', async () => {
  test.setTimeout(60_000);
  const context = await launchAtlas();
  const { page, electronApp } = context;
  try {
    await electronApp.evaluate(({ shell }) => {
      const protectedGlobal = globalThis as unknown as {
        __atlasAboutOriginalOpenExternal?: typeof shell.openExternal;
        __atlasAboutOpenedUrls?: string[];
      };
      protectedGlobal.__atlasAboutOriginalOpenExternal = shell.openExternal;
      protectedGlobal.__atlasAboutOpenedUrls = [];
      shell.openExternal = async (url: string) => {
        protectedGlobal.__atlasAboutOpenedUrls?.push(url);
        return true;
      };
    });
    await page.locator('[data-testid="about-button"]').click();
    const dialog = page.locator('[data-testid="about-dialog"]');
    await expect(dialog).toBeVisible();
    const expectedUrls = [REPOSITORY_URL, ISSUES_URL, RELEASES_URL];
    for (const [index, testId] of ['about-repo-link', 'about-issues-link', 'about-releases-link'].entries()) {
      await page.locator(`[data-testid="${testId}"]`).click();
      await expect.poll(() => electronApp.evaluate(() => {
        const protectedGlobal = globalThis as unknown as { __atlasAboutOpenedUrls?: string[] };
        return protectedGlobal.__atlasAboutOpenedUrls ?? [];
      })).toEqual(expectedUrls.slice(0, index + 1));
      await expect(dialog).toBeVisible();
    }
    await expect.poll(() => electronApp.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1);
    const networkEntries = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => entry.name).filter((name) => /^https?:/i.test(name)));
    expect(networkEntries).toEqual([]);
    expect(context.pageErrors).toEqual([]);
    expect(context.consoleErrors).toEqual([]);
    await electronApp.evaluate(({ shell }) => {
      const protectedGlobal = globalThis as unknown as { __atlasAboutOriginalOpenExternal?: typeof shell.openExternal };
      if (protectedGlobal.__atlasAboutOriginalOpenExternal) shell.openExternal = protectedGlobal.__atlasAboutOriginalOpenExternal;
    });
  } finally {
    await closeAtlas(context);
  }
});
