import { describe, expect, it } from 'vitest';
import {
  isTimelineControlTarget,
  resolveGlobalShortcut,
  type ShortcutKeyLike,
} from '../../src/lib/shortcutRouting';

const key = (value: Partial<ShortcutKeyLike>): ShortcutKeyLike => ({ key: '', ...value });

const sliderTarget = {
  tagName: 'INPUT',
  getAttribute: (name: string) => (name === 'type' ? 'range' : null),
  closest: (selector: string) => (selector.includes('.timeline-dock') && selector.includes('input') ? {} : null),
};
const timelineButtonTarget = {
  tagName: 'BUTTON',
  closest: (selector: string) => (selector.includes('.timeline-dock') && selector.includes('button') ? {} : null),
};
const bodyTarget = { tagName: 'BODY', closest: () => null };
const searchTarget = {
  tagName: 'INPUT',
  getAttribute: (name: string) => (name === 'type' ? 'text' : null),
  closest: () => null,
};

describe('global shortcut routing', () => {
  it('routes Space, arrows, Shift-arrows and slash regardless of button/range focus', () => {
    for (const target of [bodyTarget, sliderTarget, timelineButtonTarget]) {
      expect(resolveGlobalShortcut(key({ key: ' ', code: 'Space' }), target)).toEqual({
        action: 'play-pause',
        preventDefault: true,
      });
      expect(resolveGlobalShortcut(key({ key: 'ArrowLeft' }), target)).toEqual({
        action: 'previous-year',
        preventDefault: true,
      });
      expect(resolveGlobalShortcut(key({ key: 'ArrowRight' }), target)).toEqual({
        action: 'next-year',
        preventDefault: true,
      });
      expect(resolveGlobalShortcut(key({ key: 'ArrowLeft', shiftKey: true }), target)).toEqual({
        action: 'previous-event',
        preventDefault: true,
      });
      expect(resolveGlobalShortcut(key({ key: 'ArrowRight', shiftKey: true }), target)).toEqual({
        action: 'next-event',
        preventDefault: true,
      });
      expect(resolveGlobalShortcut(key({ key: '/' }), target)).toEqual({
        action: 'focus-search',
        preventDefault: true,
      });
    }
  });

  it('isolates only textual inputs, textareas, selects and contentEditable hosts', () => {
    for (const target of [
      searchTarget,
      { tagName: 'TEXTAREA' },
      { tagName: 'SELECT' },
      { tagName: 'DIV', isContentEditable: true },
    ]) {
      expect(resolveGlobalShortcut(key({ key: ' ', code: 'Space' }), target)).toEqual({
        action: null,
        preventDefault: false,
      });
      expect(resolveGlobalShortcut(key({ key: 'ArrowLeft' }), target)).toEqual({
        action: null,
        preventDefault: false,
      });
    }
    // WASD/zoom are routed by AtlasMap through the same isEditableTarget
    // classifier; the app-level router must not consume them.
    expect(resolveGlobalShortcut(key({ key: 'w', code: 'KeyW' }), bodyTarget)).toEqual({
      action: null,
      preventDefault: false,
    });
    expect(resolveGlobalShortcut(key({ key: 'd', code: 'KeyD' }), sliderTarget)).toEqual({
      action: null,
      preventDefault: false,
    });
  });

  it('swallows unhandled arrow-up/down on timeline controls but not on the map/body', () => {
    for (const target of [sliderTarget, timelineButtonTarget]) {
      expect(isTimelineControlTarget(target)).toBe(true);
      expect(resolveGlobalShortcut(key({ key: 'ArrowUp' }), target)).toEqual({
        action: null,
        preventDefault: true,
      });
      expect(resolveGlobalShortcut(key({ key: 'ArrowDown' }), target)).toEqual({
        action: null,
        preventDefault: true,
      });
    }
    expect(isTimelineControlTarget(bodyTarget)).toBe(false);
    expect(resolveGlobalShortcut(key({ key: 'ArrowUp' }), bodyTarget)).toEqual({
      action: null,
      preventDefault: false,
    });
  });

  it('leaves modifier chords to the browser/control and ignores non-atlas keys', () => {
    for (const target of [bodyTarget, sliderTarget]) {
      for (const modifiers of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
        expect(resolveGlobalShortcut(key({ key: 'ArrowRight', ...modifiers }), target)).toEqual({
          action: null,
          preventDefault: false,
        });
      }
      expect(resolveGlobalShortcut(key({ key: 'Enter' }), target)).toEqual({
        action: null,
        preventDefault: false,
      });
    }
  });
});
