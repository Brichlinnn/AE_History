export interface LeftPanelLayout {
  collapsed: boolean;
  width: number;
  keyDockExpanded: boolean;
}

export const LEFT_PANEL_STORAGE_KEY = 'uk-us-history-atlas.left-panel.v1';
export const LEFT_PANEL_MIN_WIDTH = 300;
export const LEFT_PANEL_DEFAULT_WIDTH = 334;
export const LEFT_PANEL_MAX_WIDTH = 400;
export const LEFT_PANEL_COLLAPSED_WIDTH = 48;

export function clampLeftPanelWidth(width: number): number {
  if (!Number.isFinite(width)) return LEFT_PANEL_DEFAULT_WIDTH;
  return Math.round(Math.min(LEFT_PANEL_MAX_WIDTH, Math.max(LEFT_PANEL_MIN_WIDTH, width)));
}

export function defaultLeftPanelLayout(viewHeight = 900): LeftPanelLayout {
  void viewHeight;
  return {
    collapsed: false,
    width: LEFT_PANEL_DEFAULT_WIDTH,
    // The tray stays out of the list's way until the user opens it (or has a
    // saved expanded preference). This makes the initial layout predictable.
    keyDockExpanded: false,
  };
}

export function normalizeLeftPanelLayout(
  value: unknown,
  fallback: LeftPanelLayout = defaultLeftPanelLayout(),
): LeftPanelLayout {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return fallback;
  const record = value as Record<string, unknown>;
  return {
    collapsed: typeof record.collapsed === 'boolean' ? record.collapsed : fallback.collapsed,
    width: typeof record.width === 'number' ? clampLeftPanelWidth(record.width) : fallback.width,
    keyDockExpanded:
      typeof record.keyDockExpanded === 'boolean' ? record.keyDockExpanded : fallback.keyDockExpanded,
  };
}

export function parseLeftPanelLayout(
  raw: string | null,
  fallback: LeftPanelLayout = defaultLeftPanelLayout(),
): LeftPanelLayout {
  if (!raw) return fallback;
  try {
    return normalizeLeftPanelLayout(JSON.parse(raw), fallback);
  } catch {
    return fallback;
  }
}

export function loadLeftPanelLayout(
  storage?: Pick<Storage, 'getItem'> | null,
  viewHeight = typeof window !== 'undefined' ? window.innerHeight : 900,
): LeftPanelLayout {
  const fallback = defaultLeftPanelLayout(viewHeight);
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    return parseLeftPanelLayout(target?.getItem(LEFT_PANEL_STORAGE_KEY) ?? null, fallback);
  } catch {
    return fallback;
  }
}

export function saveLeftPanelLayout(
  layout: LeftPanelLayout,
  storage?: Pick<Storage, 'setItem'> | null,
): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    target?.setItem(
      LEFT_PANEL_STORAGE_KEY,
      JSON.stringify({
        collapsed: layout.collapsed,
        width: clampLeftPanelWidth(layout.width),
        keyDockExpanded: layout.keyDockExpanded,
      }),
    );
  } catch {
    // Storage is an enhancement only; blocked/quota storage must not break the atlas.
  }
}
