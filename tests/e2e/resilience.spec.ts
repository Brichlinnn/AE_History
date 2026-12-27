import { expect, test } from '@playwright/test';
import electronPath from 'electron';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  APP_ROOT,
  closeAtlas,
  dataPayload,
  launchAtlas,
  readMainLog,
  waitForAtlasReady,
  waitForLog,
} from './atlasApp';

test('first run creates a missing profile directory before taking the single-instance lock', async () => {
  const firstRunProfile = path.join(
    os.tmpdir(),
    `atlas-e2e-first-run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
  expect(fs.existsSync(firstRunProfile)).toBe(false);
  const context = await launchAtlas({ userDataDir: firstRunProfile });
  try {
    expect(fs.existsSync(firstRunProfile)).toBe(true);
    expect(context.logPath.startsWith(firstRunProfile)).toBe(true);
    const log = readMainLog(context);
    expect(log).toContain('Application starting');
    expect(log).toContain('"userDataDirectory":"');
    expect(log).toContain('Atlas data loaded');
    expect(log).toContain('Offline map ready');
    await expect(context.page.locator('[data-testid="stream-window"]').first()).toHaveText(
      '当前窗口：1700-01-01 至 1700-12-31',
    );
    // 16 key places exist in data; the 1700 snapshot exposes the 11 founded/chartered by then.
    expect(await context.page.locator('[data-testid^="key-place-"]').count()).toBe(11);
  } finally {
    await closeAtlas(context);
  }
});

test('shows a load-failure screen, logs the failure, and recovers through Retry when data becomes readable again', async () => {
  const context = await launchAtlas();
  const { page, electronApp } = context;
  try {
    await electronApp.evaluate(({ ipcMain }) => {
      ipcMain.removeHandler('history-atlas:read-data');
      ipcMain.handle('history-atlas:read-data', () => {
        throw new Error('E2E simulated data read failure');
      });
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    const errorScreen = page.locator('[data-testid="error-screen"]');
    await expect(errorScreen).toBeVisible({ timeout: 20_000 });
    await expect(errorScreen).toContainText('离线史料加载失败');
    await expect(errorScreen).toContainText('E2E simulated data read failure');
    await expect(page.locator('[data-testid="retry-load-button"]')).toBeVisible();
    await expect(page.locator('[data-testid="restart-app-button"]')).toBeVisible();
    await waitForLog(context, /Failed to load atlas data.*E2E simulated data read failure/);
    await page.waitForLoadState('load');
    // Let the reload's navigation settle fully before swapping the IPC
    // handler from the test process; a busy renderer can otherwise have its
    // execution context replaced while electronApp.evaluate is in flight.
    await page.waitForTimeout(650);

    for (let attempt = 0; ; attempt += 1) {
      try {
        await electronApp.evaluate(({ ipcMain }, files) => {
          ipcMain.removeHandler('history-atlas:read-data');
          ipcMain.handle('history-atlas:read-data', (_event, fileName: unknown) => {
            if (typeof fileName !== 'string' || !Object.prototype.hasOwnProperty.call(files, fileName)) {
              throw new Error('Unsupported data file');
            }
            return (files as Record<string, unknown>)[fileName];
          });
        }, dataPayload());
        break;
      } catch (error) {
        if (attempt >= 3) throw error;
        await page.waitForTimeout(350);
      }
    }

    await page.locator('[data-testid="retry-load-button"]').click();
    await waitForAtlasReady(context);
    await expect(page.locator('[data-testid="stream-window"]').first()).toHaveText(
      '当前窗口：1700-01-01 至 1700-12-31',
    );
    await expect(page.locator('[data-testid="stream-item"]')).toHaveCount(1);
    await expect(page.locator('[data-testid^="key-place-"]')).toHaveCount(11);
    expect(context.consoleErrors).toEqual([]);
    expect(context.pageErrors).toEqual([]);
  } finally {
    await closeAtlas(context);
  }
});

test('captures window.onerror and unhandledrejection, then logs render-process-gone and offers restart', async () => {
  const context = await launchAtlas();
  const { page, electronApp } = context;
  try {
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error('ATLAS_E2E_SYNC_ERROR');
      }, 0);
    });
    await waitForLog(context, /\[renderer:window\.onerror\].*ATLAS_E2E_SYNC_ERROR/);
    await page.evaluate(() => {
      void Promise.reject(new Error('ATLAS_E2E_UNHANDLED_REJECTION'));
    });
    await waitForLog(context, /\[renderer:window\.onunhandledrejection\].*ATLAS_E2E_UNHANDLED_REJECTION/);
    await expect(page.locator('[data-testid="app-root"]')).toHaveCount(1);

    await electronApp.evaluate(({ dialog, app }) => {
      const protectedGlobal = globalThis as unknown as Record<string, unknown>;
      protectedGlobal.__atlasOriginalShowMessageBox = dialog.showMessageBox;
      protectedGlobal.__atlasOriginalRelaunch = app.relaunch;
      protectedGlobal.__atlasOriginalExit = app.exit;
      protectedGlobal.__atlasCrashPrompt = null;
      protectedGlobal.__atlasRelaunchCalled = false;
      protectedGlobal.__atlasExitArgs = null;
      dialog.showMessageBox = (async (...args: unknown[]) => {
        const options = args[args.length - 1] as {
          message: string;
          detail: string;
          buttons: string[];
          defaultId: number;
          cancelId: number;
        };
        protectedGlobal.__atlasCrashPrompt = {
          message: options.message,
          detail: options.detail,
          buttons: options.buttons,
          defaultId: options.defaultId,
          cancelId: options.cancelId,
        };
        return { response: 0, checkboxChecked: false };
      }) as typeof dialog.showMessageBox;
      app.relaunch = (() => {
        protectedGlobal.__atlasRelaunchCalled = true;
      }) as typeof app.relaunch;
      app.exit = ((...args: unknown[]) => {
        protectedGlobal.__atlasExitArgs = args;
      }) as typeof app.exit;
    });
    await electronApp.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0].webContents.forcefullyCrashRenderer();
    });
    const log = await waitForLog(context, /\[crash\] User chose to restart after renderer exit/, 15_000);
    expect(log).toMatch(/\[ERROR\] \[crash\] render-process-gone.*"reason":"crashed"/);

    const crashResult = await electronApp.evaluate(() => {
      const protectedGlobal = globalThis as unknown as Record<string, unknown>;
      return {
        prompt: protectedGlobal.__atlasCrashPrompt,
        relaunchCalled: protectedGlobal.__atlasRelaunchCalled,
        exitArgs: protectedGlobal.__atlasExitArgs,
      };
    });
    expect(crashResult.relaunchCalled).toBe(true);
    expect(crashResult.exitArgs).toEqual([0]);
    expect(crashResult.prompt).toMatchObject({
      message: '地图窗口意外退出',
      buttons: ['重新启动', '退出'],
      defaultId: 0,
      cancelId: 1,
    });
    expect(String((crashResult.prompt as { detail?: string }).detail)).toContain('\\logs\\main.log');

    await electronApp.evaluate(({ dialog, app }) => {
      const protectedGlobal = globalThis as unknown as Record<string, unknown>;
      dialog.showMessageBox = protectedGlobal.__atlasOriginalShowMessageBox as typeof dialog.showMessageBox;
      app.relaunch = protectedGlobal.__atlasOriginalRelaunch as typeof app.relaunch;
      app.exit = protectedGlobal.__atlasOriginalExit as typeof app.exit;
    });
  } finally {
    await closeAtlas(context);
  }
});

test('second launch exits promptly and focuses the single existing app window', async () => {
  const context = await launchAtlas();
  const { electronApp } = context;
  try {
    const secondInstanceEnvironment = { ...process.env, ATLAS_USER_DATA_DIR: context.userDataDir };
    delete secondInstanceEnvironment.ELECTRON_RUN_AS_NODE;
    const second = spawn(String(electronPath), [APP_ROOT], {
      cwd: APP_ROOT,
      env: secondInstanceEnvironment,
      stdio: 'ignore',
      windowsHide: false,
    });
    const exitCode = await new Promise<number | null>((resolve, reject) => {
      const timer = setTimeout(() => {
        second.kill();
        reject(new Error('Second Electron instance did not exit within 20 seconds'));
      }, 20_000);
      second.on('exit', (code) => {
        clearTimeout(timer);
        resolve(code);
      });
      second.on('error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
    });
    expect(exitCode).toBe(0);
    const log = await waitForLog(context, /Existing window focused.*"source":"second-instance"/, 10_000);
    expect(log).toContain('Second instance launched; focusing existing window');
    await expect
      .poll(() =>
        electronApp.evaluate(({ BrowserWindow }) => {
          const windows = BrowserWindow.getAllWindows();
          return {
            count: windows.length,
            isFocused: windows[0]?.isFocused() ?? false,
            isVisible: windows[0]?.isVisible() ?? false,
          };
        }),
      )
      .toEqual({ count: 1, isFocused: true, isVisible: true });
    expect(readMainLog(context)).toContain('Existing window focused');
  } finally {
    await closeAtlas(context);
  }
});
