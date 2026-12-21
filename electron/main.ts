import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  session,
  shell,
  type RenderProcessGoneDetails,
  type Session,
} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { getDataDirectory, readDataFile } from './dataStore';
import { isAllowedExternalUrl } from './externalLinks';
import { appendLog, getLogFilePath, initLogging, type LogLevel } from './logger';

const APP_NAME = 'AngloAmericanHistoryAtlas';
const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL?.trim() || '';
const isDev = !app.isPackaged && Boolean(DEV_SERVER_URL);

let mainWindow: BrowserWindow | null = null;
let crashDialogOpen = false;
let isQuitting = false;
let ipcRegistered = false;
let dataDirectory = '';

function resolveUserDataDirectory(): string {
  const override = process.env.ATLAS_USER_DATA_DIR?.trim();
  if (override) return path.resolve(override);
  return path.join(app.getPath('appData'), APP_NAME);
}

function logBootDetails(userDataDirectory: string): void {
  appendLog('info', 'main', 'Application starting', {
    version: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
    arch: process.arch,
    packaged: app.isPackaged,
    userDataDirectory,
    dataDirectory,
    logPath: getLogFilePath(),
    development: isDev,
  });
}

function focusMainWindow(source: string): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    appendLog('warn', 'single-instance', 'Focus requested before a window existed', { source });
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  if (!mainWindow.isVisible()) mainWindow.show();
  mainWindow.moveTop();
  mainWindow.focus();
  mainWindow.webContents.focus();
  appendLog('info', 'single-instance', 'Existing window focused', { source });
}

function validateRendererLog(payload: unknown): {
  level: LogLevel;
  scope: string;
  message: string;
  details?: unknown;
} | null {
  if (!payload || typeof payload !== 'object') return null;
  const candidate = payload as Record<string, unknown>;
  const allowedLevels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
  const level = allowedLevels.includes(candidate.level as LogLevel)
    ? (candidate.level as LogLevel)
    : 'info';
  const scope =
    typeof candidate.scope === 'string' && /^[a-zA-Z0-9:_.-]{1,80}$/.test(candidate.scope)
      ? candidate.scope
      : 'renderer';
  const message =
    typeof candidate.message === 'string'
      ? candidate.message.slice(0, 2000)
      : String(candidate.message ?? '').slice(0, 2000);
  if (!message) return null;
  return { level, scope: `renderer:${scope}`, message, details: candidate.details };
}

function registerIpcHandlers(): void {
  if (ipcRegistered) return;
  ipcRegistered = true;

  ipcMain.handle('history-atlas:read-data', (_event, fileName: unknown) => {
    try {
      return readDataFile(dataDirectory, fileName);
    } catch (error) {
      appendLog('error', 'data', 'Failed to read bundled data', {
        fileName,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  });

  ipcMain.handle('history-atlas:app-info', () => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
    packaged: app.isPackaged,
    userDataPath: app.getPath('userData'),
    logPath: getLogFilePath(),
  }));

  ipcMain.handle('history-atlas:open-external', async (_event, rawUrl: unknown) => {
    if (!isAllowedExternalUrl(rawUrl)) {
      appendLog('warn', 'external-link', 'Rejected an untrusted or unsupported URL', { rawUrl });
      return false;
    }
    try {
      await shell.openExternal(rawUrl);
      appendLog('info', 'external-link', 'Opened source in the system browser', { url: rawUrl });
      return true;
    } catch (error) {
      appendLog('error', 'external-link', 'Failed to open source URL', {
        url: rawUrl,
        error: error instanceof Error ? error.message : String(error),
      });
      return false;
    }
  });

  ipcMain.on('history-atlas:log', (_event, payload: unknown) => {
    const entry = validateRendererLog(payload);
    if (entry) appendLog(entry.level, entry.scope, entry.message, entry.details);
  });

  ipcMain.on('history-atlas:relaunch', () => {
    appendLog('info', 'lifecycle', 'Renderer requested an application restart');
    isQuitting = true;
    app.relaunch();
    app.exit(0);
  });
}

function installNetworkGuard(targetSession: Session): void {
  targetSession.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    (details, callback) => {
      if (
        isDev &&
        (details.url.startsWith(DEV_SERVER_URL) ||
          details.url.startsWith(DEV_SERVER_URL.replace(/^http/, 'ws')))
      ) {
        callback({ cancel: false });
        return;
      }
      appendLog('warn', 'network-guard', 'Blocked a runtime network request', {
        url: details.url,
        resourceType: details.resourceType,
      });
      callback({ cancel: true });
    },
  );

  targetSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });
  targetSession.setPermissionCheckHandler(() => false);
}

function friendlyCrashReason(reason: string): string {
  switch (reason) {
    case 'crashed':
      return '渲染进程崩溃';
    case 'oom':
      return '内存不足';
    case 'killed':
      return '渲染进程被终止';
    case 'launch-failed':
      return '渲染进程启动失败';
    case 'integrity-failure':
      return '完整性校验失败';
    default:
      return '渲染进程异常退出';
  }
}

async function handleRendererGone(
  window: BrowserWindow,
  details: RenderProcessGoneDetails,
): Promise<void> {
  if (isQuitting || crashDialogOpen) return;
  crashDialogOpen = true;
  appendLog('error', 'crash', 'render-process-gone', {
    reason: details.reason,
    exitCode: details.exitCode,
  });
  const options = {
    type: 'error' as const,
    title: '英美历史地图',
    message: '地图窗口意外退出',
    detail:
      `原因：${friendlyCrashReason(details.reason)}（${details.reason}，退出码 ${details.exitCode}）。\n` +
      `诊断日志已写入：\n${getLogFilePath()}\n\n` +
      '可以立即重新启动应用恢复使用；无需重新安装。',
    buttons: ['重新启动', '退出'],
    defaultId: 0,
    cancelId: 1,
    noLink: true,
  };
  let response = 1;
  try {
    const result = window.isDestroyed()
      ? await dialog.showMessageBox(options)
      : await dialog.showMessageBox(window, options);
    response = result.response;
  } catch (error) {
    appendLog('error', 'crash', 'Failed to show the crash dialog', {
      error: error instanceof Error ? error.message : String(error),
    });
    response = 0;
  }
  crashDialogOpen = false;
  if (response === 0) {
    appendLog('info', 'crash', 'User chose to restart after renderer exit');
    isQuitting = true;
    app.relaunch();
    app.exit(0);
  } else {
    appendLog('info', 'crash', 'User chose to exit after renderer exit');
    isQuitting = true;
    app.quit();
  }
}

function attachWindowGuards(window: BrowserWindow): void {
  const contents = window.webContents;

  contents.on('render-process-gone', (_event, details) => {
    void handleRendererGone(window, details);
  });

  contents.on('unresponsive', () => {
    appendLog('warn', 'window', 'Renderer became unresponsive');
  });

  contents.on('responsive', () => {
    appendLog('info', 'window', 'Renderer became responsive again');
  });

  contents.on('preload-error', (_event, preloadPath, error) => {
    appendLog('error', 'preload', 'Preload script failed', {
      preloadPath,
      error: error.message,
      stack: error.stack,
    });
  });

  contents.on('did-fail-load', (_event, errorCode, errorDescription, validatedUrl, isMainFrame) => {
    if (!isMainFrame) return;
    appendLog('error', 'window', 'Main frame failed to load', {
      errorCode,
      errorDescription,
      validatedUrl,
    });
  });

  contents.on('will-navigate', (event, url) => {
    const permitted =
      (isDev && url.startsWith(DEV_SERVER_URL)) ||
      (!isDev && url.startsWith('file://') && !url.includes('..'));
    if (!permitted) {
      event.preventDefault();
      appendLog('warn', 'window', 'Blocked renderer navigation', { url });
    }
  });

  contents.on('will-attach-webview', (event) => {
    event.preventDefault();
    appendLog('warn', 'window', 'Blocked webview attachment');
  });

  contents.setWindowOpenHandler(({ url }) => {
    appendLog('warn', 'window', 'Blocked renderer window.open request', { url });
    return { action: 'deny' };
  });
}

function createMainWindow(): void {
  const preloadPath = path.join(__dirname, 'preload.js');
  const iconPath = [
    path.join(process.resourcesPath, 'icon.png'),
    path.join(app.getAppPath(), 'build', 'icon.png'),
  ].find((candidate) => fs.existsSync(candidate));
  const window = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1180,
    minHeight: 740,
    show: false,
    backgroundColor: '#08171f',
    title: '英美历史地图',
    ...(iconPath ? { icon: iconPath } : {}),
    autoHideMenuBar: true,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });
  mainWindow = window;
  attachWindowGuards(window);

  window.once('ready-to-show', () => {
    if (window.isDestroyed()) return;
    window.show();
    appendLog('info', 'window', 'Main window ready and shown', {
      bounds: window.getBounds(),
    });
  });

  window.on('closed', () => {
    appendLog('info', 'window', 'Main window closed');
    if (mainWindow === window) mainWindow = null;
  });

  appendLog('info', 'window', 'Loading renderer', {
    mode: isDev ? 'development-server' : 'bundled-files',
  });
  if (isDev) {
    void window.loadURL(DEV_SERVER_URL).catch((error: unknown) => {
      appendLog('error', 'window', 'Failed to load development server', {
        error: error instanceof Error ? error.message : String(error),
      });
    });
  } else {
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    void window.loadFile(indexPath).catch((error: unknown) => {
      appendLog('error', 'window', 'Failed to load bundled index.html', {
        indexPath,
        error: error instanceof Error ? error.message : String(error),
      });
    });
  }
}

function bootstrap(userDataDirectory: string): void {
  process.on('uncaughtException', (error) => {
    appendLog('error', 'process', 'uncaughtException', {
      name: error.name,
      message: error.message,
      stack: error.stack,
    });
  });
  process.on('unhandledRejection', (reason) => {
    appendLog('error', 'process', 'unhandledRejection', {
      reason: reason instanceof Error ? { name: reason.name, message: reason.message, stack: reason.stack } : String(reason),
    });
  });
  app.on('child-process-gone', (_event, details) => {
    appendLog('error', 'process', 'child-process-gone', details);
  });

  dataDirectory = getDataDirectory({
    isPackaged: app.isPackaged,
    appPath: app.getAppPath(),
    resourcesPath: process.resourcesPath,
  });
  logBootDetails(userDataDirectory);

  app.on('second-instance', (_event, argv, workingDirectory) => {
    appendLog('info', 'single-instance', 'Second instance launched; focusing existing window', {
      argv: argv.slice(1),
      workingDirectory,
    });
    focusMainWindow('second-instance');
  });

  app.on('before-quit', () => {
    isQuitting = true;
    appendLog('info', 'lifecycle', 'Application is quitting');
  });

  app.on('window-all-closed', () => {
    appendLog('info', 'lifecycle', 'All windows closed', { crashDialogOpen });
    if (process.platform !== 'darwin' && !crashDialogOpen) app.quit();
  });

  void app.whenReady().then(() => {
    app.setAppUserModelId('com.angloamericanhistoryatlas.desktop');
    Menu.setApplicationMenu(null);
    registerIpcHandlers();
    installNetworkGuard(session.defaultSession);
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
      else focusMainWindow('activate');
    });
  });
}

// Resolve the profile directory before requesting the lock so both production
// (%APPDATA%\AngloAmericanHistoryAtlas) and isolated automated-test profiles
// get their own single-instance scope.
const requestedUserDataDirectory = resolveUserDataDirectory();
try {
  // requestSingleInstanceLock() needs the profile directory to exist when a
  // custom userData path is set. On a first run %APPDATA%\AngloAmericanHistoryAtlas
  // does not exist yet, so create it before setting the path and taking the lock.
  fs.mkdirSync(requestedUserDataDirectory, { recursive: true });
} catch (error) {
  console.error('Unable to create application user-data directory', error);
}
app.setPath('userData', requestedUserDataDirectory);

try {
  initLogging(path.join(requestedUserDataDirectory, 'logs'));
} catch (error) {
  console.error('Unable to initialize application logging', error);
}
appendLog('info', 'lifecycle', 'Requesting single-instance lock', {
  profile: requestedUserDataDirectory,
  packaged: app.isPackaged,
  executable: process.execPath,
  argv: process.argv.slice(1),
});
const hasSingleInstanceLock = app.requestSingleInstanceLock();
appendLog('info', 'lifecycle', 'Single-instance lock result', { acquired: hasSingleInstanceLock });

if (!hasSingleInstanceLock) {
  appendLog('info', 'single-instance', 'Another instance already owns this profile; exiting');
  app.quit();
} else {
  bootstrap(requestedUserDataDirectory);
}
