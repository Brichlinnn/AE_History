import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const APP_ROOT = path.resolve(__dirname, '..', '..');
export const DATA_FILES = [
  'events.json',
  'places.json',
  'key_places.json',
  'countries.geojson',
  'territories.geojson',
] as const;

export interface AtlasContext {
  electronApp: ElectronApplication;
  page: Page;
  userDataDir: string;
  logPath: string;
  consoleErrors: string[];
  pageErrors: string[];
}

export interface LaunchOptions {
  waitForAtlas?: boolean;
  /** Optional explicit profile path. It is intentionally NOT created, to cover first-run directory creation. */
  userDataDir?: string;
}

export async function launchAtlas(options: LaunchOptions = {}): Promise<AtlasContext> {
  const userDataDir = options.userDataDir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-e2e-'));
  const launchEnvironment = { ...process.env, ATLAS_USER_DATA_DIR: userDataDir };
  delete launchEnvironment.ELECTRON_RUN_AS_NODE;
  const electronApp = await electron.launch({
    args: [APP_ROOT],
    cwd: APP_ROOT,
    env: launchEnvironment,
  });
  const page = await electronApp.firstWindow();
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => {
    pageErrors.push(error.message);
  });
  const context: AtlasContext = {
    electronApp,
    page,
    userDataDir,
    logPath: path.join(userDataDir, 'logs', 'main.log'),
    consoleErrors,
    pageErrors,
  };
  if (options.waitForAtlas !== false) {
    await waitForAtlasReady(context);
  }
  return context;
}

export async function waitForAtlasReady(context: AtlasContext): Promise<void> {
  await context.page.waitForSelector('[data-testid="app-root"]', { timeout: 25_000 });
  await context.page.waitForSelector('[data-testid="map-loading"]', { state: 'detached', timeout: 35_000 });
  await context.page.waitForSelector('[data-testid^="key-place-"]', { timeout: 15_000 });
  // Leave time for the freshly launched renderer's initial navigation and
  // first React effects to settle before tests touch main-process IPC.
  await context.page.waitForTimeout(700);
}

export async function closeAtlas(context: AtlasContext): Promise<void> {
  try {
    await context.electronApp.close();
  } catch {
    // The process may already have exited after a crash-recovery test.
  }
  try {
    fs.rmSync(context.userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    // Temporary profile cleanup is best-effort; it must never hide a test result.
  }
}

export function readMainLog(context: AtlasContext): string {
  return fs.existsSync(context.logPath) ? fs.readFileSync(context.logPath, 'utf8') : '';
}

export async function waitForLog(
  context: AtlasContext,
  pattern: RegExp,
  timeout = 10_000,
): Promise<string> {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const content = readMainLog(context);
    if (pattern.test(content)) return content;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out waiting for main.log pattern: ${pattern}`);
}

// The bottom window pill was removed in v11; the event-stream header still
// carries the full natural-unit window wording, so semantic tests read that.
export async function currentWindowText(page: Page): Promise<string> {
  return (await page.locator('[data-testid="stream-window"]').first().innerText()).trim();
}

/** Select an option from the custom dark SelectMenu (no native select element). */
export async function chooseSelectOption(page: Page, testId: string, value: string): Promise<void> {
  const trigger = page.locator(`[data-testid="${testId}"]`);
  await trigger.click();
  await page.locator(`[data-testid="${testId}-option-${value}"]`).click();
  await trigger.blur();
}

/** Open/close the bottom map-key tray (collapsed by default since stage 3). */
export async function setKeyDockExpanded(page: Page, expanded: boolean): Promise<void> {
  const toggle = page.locator('[data-testid="legend-toggle"]');
  if ((await toggle.getAttribute('aria-expanded')) !== String(expanded)) await toggle.click();
  await toggle.blur();
}

export function dataPayload(): Record<string, unknown> {
  return Object.fromEntries(
    DATA_FILES.map((fileName) => [
      fileName,
      JSON.parse(fs.readFileSync(path.join(APP_ROOT, 'data', fileName), 'utf8')),
    ]),
  );
}
