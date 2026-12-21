import { contextBridge, ipcRenderer } from 'electron';

type RendererLogLevel = 'debug' | 'info' | 'warn' | 'error';

const historyAtlasApi = {
  readData: (fileName: string): Promise<unknown> =>
    ipcRenderer.invoke('history-atlas:read-data', fileName) as Promise<unknown>,
  log: (
    level: RendererLogLevel,
    scope: string,
    message: string,
    details?: unknown,
  ): void => {
    ipcRenderer.send('history-atlas:log', { level, scope, message, details });
  },
  openExternal: (url: string): Promise<boolean> =>
    ipcRenderer.invoke('history-atlas:open-external', url) as Promise<boolean>,
  getAppInfo: (): Promise<{
    version: string;
    electron: string;
    chrome: string;
    node: string;
    platform: string;
    packaged: boolean;
    userDataPath: string;
    logPath: string;
  }> => ipcRenderer.invoke('history-atlas:app-info') as Promise<{
    version: string;
    electron: string;
    chrome: string;
    node: string;
    platform: string;
    packaged: boolean;
    userDataPath: string;
    logPath: string;
  }>,
  restartApp: (): void => {
    ipcRenderer.send('history-atlas:relaunch');
  },
};

contextBridge.exposeInMainWorld('historyAtlas', Object.freeze(historyAtlasApi));
