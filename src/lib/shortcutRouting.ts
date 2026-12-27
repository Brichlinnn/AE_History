import { isEditableTarget } from './mapKeyboardPan';
import { isAtlasControlTarget } from './keyboardScope';

export type GlobalShortcutAction =
  | 'play-pause'
  | 'previous-event'
  | 'next-event'
  | 'previous-year'
  | 'next-year'
  | 'focus-search';

export interface ShortcutKeyLike {
  key: string;
  code?: string;
  shiftKey?: boolean;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
}

export interface ShortcutResolution {
  action: GlobalShortcutAction | null;
  preventDefault: boolean;
}

const NONE: ShortcutResolution = { action: null, preventDefault: false };

/** The footer's native range is pointer-only; every footer button is included. */
export function isTimelineControlTarget(target: unknown): boolean {
  if (!target || typeof target !== 'object') return false;
  const element = target as { closest?: (selector: string) => unknown };
  if (typeof element.closest !== 'function') return false;
  return Boolean(element.closest('.timeline-dock button, .timeline-dock input[type="range"]'));
}

/**
 * Pure keyboard router for the atlas-level shortcuts. The caller handles Esc,
 * modal/about state, composition and load state; this function owns the
 * target classification, modifier rules and key-to-action mapping.
 *
 * The capture listener in App uses this before the focused control sees the
 * key. That prevents a focused range from stepping natively or a focused
 * button from being re-activated by Space, while every action still runs
 * exactly once. ArrowUp/ArrowDown on footer controls have no atlas action but
 * are swallowed so they cannot step the range either.
 */
export function resolveGlobalShortcut(
  event: ShortcutKeyLike,
  focusTarget?: unknown,
): ShortcutResolution {
  // Alt/Ctrl/Meta chords belong to the OS/browser or controls themselves.
  if (event.altKey || event.ctrlKey || event.metaKey) return NONE;
  if (isEditableTarget(focusTarget) || isAtlasControlTarget(focusTarget)) return NONE;

  const key = event.key;
  const isSpace = event.code === 'Space' || key === ' ' || key === 'Spacebar';
  if (isSpace) return { action: 'play-pause', preventDefault: true };
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    if (event.shiftKey) {
      return {
        action: key === 'ArrowLeft' ? 'previous-event' : 'next-event',
        preventDefault: true,
      };
    }
    return {
      action: key === 'ArrowLeft' ? 'previous-year' : 'next-year',
      preventDefault: true,
    };
  }
  if (key === '/') return { action: 'focus-search', preventDefault: true };
  if (
    isTimelineControlTarget(focusTarget) &&
    (key === 'ArrowUp' || key === 'ArrowDown' || key === 'Up' || key === 'Down')
  ) {
    return { action: null, preventDefault: true };
  }
  return NONE;
}
