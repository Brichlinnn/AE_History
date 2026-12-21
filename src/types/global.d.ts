import type { HistoryAtlasBridge } from './historyAtlas';

declare global {
  interface Window {
    historyAtlas: HistoryAtlasBridge;
  }
}

export {};
