import { describe, expect, it } from 'vitest';
import {
  LEFT_PANEL_DEFAULT_WIDTH,
  LEFT_PANEL_MAX_WIDTH,
  LEFT_PANEL_MIN_WIDTH,
  LEFT_PANEL_STORAGE_KEY,
  clampLeftPanelWidth,
  defaultLeftPanelLayout,
  loadLeftPanelLayout,
  normalizeLeftPanelLayout,
  parseLeftPanelLayout,
  saveLeftPanelLayout,
} from '../../src/lib/leftPanelPreferences';
import { isAtlasControlTarget } from '../../src/lib/keyboardScope';
import { resolveGlobalShortcut } from '../../src/lib/shortcutRouting';

describe('left panel layout preferences', () => {
  it('defaults to expanded 334px with the key dock closed', () => {
    expect(defaultLeftPanelLayout()).toEqual({ collapsed: false, width: 334, keyDockExpanded: false });
    expect(LEFT_PANEL_DEFAULT_WIDTH).toBe(334);
    expect(LEFT_PANEL_MIN_WIDTH).toBe(300);
    expect(LEFT_PANEL_MAX_WIDTH).toBe(400);
  });

  it('clamps width and normalizes only booleans/number fields', () => {
    expect(clampLeftPanelWidth(200)).toBe(300);
    expect(clampLeftPanelWidth(999)).toBe(400);
    expect(clampLeftPanelWidth(Number.NaN)).toBe(334);
    expect(clampLeftPanelWidth(356.6)).toBe(357);
    const normalized = normalizeLeftPanelLayout({
      collapsed: true,
      width: 999,
      keyDockExpanded: true,
      sortMode: 'date-desc',
      query: 'ignored',
    });
    expect(normalized).toEqual({ collapsed: true, width: 400, keyDockExpanded: true });
    expect(Object.keys(normalized)).toEqual(['collapsed', 'width', 'keyDockExpanded']);
    expect(normalizeLeftPanelLayout(null)).toEqual(defaultLeftPanelLayout());
    expect(normalizeLeftPanelLayout({ width: 'wide' }, { collapsed: true, width: 350, keyDockExpanded: true })).toEqual({
      collapsed: true,
      width: 350,
      keyDockExpanded: true,
    });
  });

  it('parses bad/partial JSON safely and keeps only layout fields', () => {
    expect(parseLeftPanelLayout('{not json')).toEqual(defaultLeftPanelLayout());
    expect(parseLeftPanelLayout(null)).toEqual(defaultLeftPanelLayout());
    expect(parseLeftPanelLayout(JSON.stringify({ collapsed: true, width: 260, keyDockExpanded: true }))).toEqual({
      collapsed: true,
      width: 300,
      keyDockExpanded: true,
    });
    expect(parseLeftPanelLayout(JSON.stringify({ collapsed: false, width: 380 }))).toEqual({
      collapsed: false,
      width: 380,
      keyDockExpanded: false,
    });
    expect(parseLeftPanelLayout(JSON.stringify({ width: 380 }), { collapsed: true, width: 334, keyDockExpanded: true })).toEqual({
      collapsed: true,
      width: 380,
      keyDockExpanded: true,
    });
  });

  it('loads/saves the versioned key and never throws when storage is blocked', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    };
    const layout = { collapsed: true, width: 388, keyDockExpanded: true };
    saveLeftPanelLayout(layout, storage);
    expect(store.has(LEFT_PANEL_STORAGE_KEY)).toBe(true);
    expect(loadLeftPanelLayout(storage)).toEqual(layout);
    expect(Object.keys(JSON.parse(store.get(LEFT_PANEL_STORAGE_KEY)!))).toEqual([
      'collapsed',
      'width',
      'keyDockExpanded',
    ]);
    expect(() => saveLeftPanelLayout(layout, { setItem: () => { throw new Error('blocked'); } })).not.toThrow();
    expect(loadLeftPanelLayout({ getItem: () => { throw new Error('blocked'); } })).toEqual(defaultLeftPanelLayout());
    expect(loadLeftPanelLayout(null)).toEqual(defaultLeftPanelLayout());
  });
});

describe('left-panel keyboard ownership', () => {
  const controlTarget = { closest: (selector: string) => (selector.includes('data-atlas-keyboard-scope') ? {} : null) };
  const plainButton = { closest: () => null };

  it('recognizes control-scope ancestors and rejects non-controls', () => {
    expect(isAtlasControlTarget(controlTarget)).toBe(true);
    expect(isAtlasControlTarget(plainButton)).toBe(false);
    expect(isAtlasControlTarget(null)).toBe(false);
  });

  it('returns no global shortcut for Space/arrows/WASD/slash while a control owns focus', () => {
    for (const key of [' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', '/']) {
      const event = { key, code: key === ' ' ? 'Space' : undefined, shiftKey: false };
      expect(resolveGlobalShortcut(event, controlTarget)).toEqual({ action: null, preventDefault: false });
    }
    expect(resolveGlobalShortcut({ key: ' ', code: 'Space' }, plainButton)).toEqual({ action: 'play-pause', preventDefault: true });
  });
});
