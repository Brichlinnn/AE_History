import { _electron as electron } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const executablePath = path.resolve(
  process.argv[2] ?? path.join(root, 'release', 'win-unpacked', 'AngloAmericanHistoryAtlas.exe'),
);
const expectedVersion = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
if (!fs.existsSync(executablePath)) {
  throw new Error(`Packaged executable not found: ${executablePath}. Run "npm run dist:win" first.`);
}

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-packaged-smoke-'));
const logPath = path.join(userDataDir, 'logs', 'main.log');
const launchEnvironment = { ...process.env, ATLAS_USER_DATA_DIR: userDataDir };
// Some developer shells (including this build machine) export this Node flag;
// a real desktop double-click never does, and Electron must start normally.
delete launchEnvironment.ELECTRON_RUN_AS_NODE;
const electronApp = await electron.launch({
  executablePath,
  args: [],
  cwd: path.dirname(executablePath),
  env: launchEnvironment,
});

try {
  const page = await electronApp.firstWindow();
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.waitForSelector('[data-testid="app-root"]', { timeout: 25_000 });
  await page.waitForSelector('[data-testid="map-loading"]', { state: 'detached', timeout: 35_000 });
  await page.waitForSelector('[data-testid^="key-place-"]', { timeout: 15_000 });
  await page.waitForTimeout(400);

  assert.equal(await page.title(), '英美历史地图');
  assert.equal(await page.locator('.timeline-dock [data-testid="current-window"]').count(), 0);
  assert.equal(await page.locator('[data-testid="timeline-slider"]').getAttribute('tabindex'), '-1');
  assert.equal(
    (await page.locator('[data-testid="stream-window"]').first().innerText()).trim(),
    '当前窗口：1700-01-01 至 1700-12-31',
  );
  // 16 key places exist in data, but the 1700 year snapshot exposes the 11
  // places founded/chartered by then (future cities are hidden by design).
  assert.equal(await page.locator('[data-testid^="key-place-"]').count(), 11);
  assert.equal(await page.locator('[data-testid="key-place-chicago"]').count(), 0);
  assert.ok(
    (await page.locator('[data-testid^="map-label-"][data-visible="true"]').count()) >= 8,
    '1700 should render the main historical labels without glyph/network downloads',
  );
  // 1700's London event is merged into the key-place primary: no separate event dot.
  assert.equal(await page.locator('[data-testid^="event-marker-"]').count(), 0);
  assert.equal((await page.locator('[data-testid="place-count-london"]').innerText()).trim(), '1');
  // v21: status badges/corner notice moved into the single About/Sources dialog.
  assert.equal(await page.locator('[data-testid="seed-notice"], .runtime-badge, .source-badge').count(), 0);
  assert.doesNotMatch(await page.locator('.topbar').innerText(), /离线运行|演示数据\s*\d/);
  await page.locator('[data-testid="about-button"]').click();
  await page.waitForSelector('[data-testid="about-dialog"]');
  assert.equal((await page.locator('[data-testid="about-version"]').innerText()).trim(), `v${expectedVersion.replace(/^v/, '')}`);
  assert.match(await page.locator('[data-testid="about-dialog"]').innerText(), /AI 辅助整理声明与反馈/);
  assert.equal(await page.locator('.about-project-link').count(), 3);
  assert.equal(await page.locator('[data-testid="about-issues-link"]').getAttribute('href'), 'https://github.com/Brichlinnn/AE_History/issues');
  await page.keyboard.press('Escape');
  await page.waitForSelector('[data-testid="about-dialog"]', { state: 'detached' });

  const runtime = await electronApp.evaluate(({ app }) => ({
    isPackaged: app.isPackaged,
    appPath: app.getAppPath(),
    executable: app.getPath('exe'),
    userData: app.getPath('userData'),
  }));
  assert.equal(runtime.isPackaged, true);
  assert.match(runtime.appPath, /app\.asar$/);
  assert.equal(path.resolve(runtime.executable), executablePath);

  const info = await page.evaluate(async () => {
    const bridge = globalThis.historyAtlas;
    const application = await bridge.getAppInfo();
    const events = await bridge.readData('events.json');
    const places = await bridge.readData('places.json');
    const keyPlaces = await bridge.readData('key_places.json');
    const countries = await bridge.readData('countries.geojson');
    const territories = await bridge.readData('territories.geojson');
    return {
      application,
      events: Array.isArray(events) ? events.length : -1,
      places: Array.isArray(places) ? places.length : -1,
      keyPlaces: Array.isArray(keyPlaces) ? keyPlaces.length : -1,
      countries: countries?.features?.length ?? -1,
      territories: territories?.features?.length ?? -1,
    };
  });
  assert.equal(info.application.packaged, true);
  assert.equal(info.events, 390);
  assert.equal(info.places, 149);
  assert.equal(info.keyPlaces, 16);
  assert.equal(info.countries, 242);
  assert.equal(info.territories, 134);
  assert.deepEqual(consoleErrors, []);
  assert.deepEqual(pageErrors, []);

  const log = fs.existsSync(logPath) ? fs.readFileSync(logPath, 'utf8') : '';
  assert.match(log, /"packaged":true/);
  assert.match(log, /Atlas data loaded/);
  assert.match(log, /Offline map ready/);
  assert.doesNotMatch(log, /\[network-guard\]/);

  console.log(
    JSON.stringify(
      {
        ok: true,
        executable: executablePath,
        isPackaged: runtime.isPackaged,
        appPath: runtime.appPath,
        events: info.events,
        places: info.places,
        keyPlaces: info.keyPlaces,
        countryFeatures: info.countries,
        territoryFeatures: info.territories,
        consoleErrors: consoleErrors.length,
        pageErrors: pageErrors.length,
      },
      null,
      2,
    ),
  );
} finally {
  await electronApp.close().catch(() => undefined);
  fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
