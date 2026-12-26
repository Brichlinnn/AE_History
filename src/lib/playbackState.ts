import type { AutoFocusPhase } from './eventFocus';

/**
 * Transport state for the timeline.
 *
 * - playing: the timeline clock is advancing and may trigger a new auto-focus.
 * - autoFocusPaused: the system paused playback for event emphasis; only a live
 *   auto-focus session may resume it.
 * - userPaused: the user owns the pause; nothing may resume or auto-focus until
 *   the user explicitly plays again.
 */
export type PlaybackMode = 'playing' | 'autoFocusPaused' | 'userPaused';

export type PlaybackAction =
  | 'toggle'
  | 'autoFocusStart'
  | 'autoFocusResume'
  | 'autoFocusCancelled'
  | 'focusDisabled'
  | 'manualNavigation';

export const PLAYBACK_MODE_TEXT: Record<PlaybackMode, string> = {
  playing: '播放中',
  autoFocusPaused: '事件聚焦暂停中 · 即将继续',
  userPaused: '已手动暂停 · 当前事件锁定',
};

export function getPlaybackMode(playing: boolean, autoFocusPhase: AutoFocusPhase): PlaybackMode {
  if (autoFocusPhase !== 'idle') return 'autoFocusPaused';
  return playing ? 'playing' : 'userPaused';
}

export function transitionPlaybackMode(mode: PlaybackMode, action: PlaybackAction): PlaybackMode {
  switch (action) {
    case 'toggle':
      return mode === 'userPaused' ? 'playing' : 'userPaused';
    case 'autoFocusStart':
      // Only a running timeline can hand control to the automatic emphasis.
      return mode === 'playing' ? 'autoFocusPaused' : mode;
    case 'autoFocusResume':
      // A stale/system resume must never revive an explicit user pause.
      return mode === 'autoFocusPaused' ? 'playing' : mode;
    case 'autoFocusCancelled':
    case 'focusDisabled':
      return mode === 'autoFocusPaused' ? 'userPaused' : mode;
    case 'manualNavigation':
      return 'userPaused';
  }
}

export interface PlaybackTogglePlan {
  nextMode: PlaybackMode;
  timelineCommand: 'play' | 'pause';
}

/**
 * Space/play-button intent. In both playing and autoFocusPaused it stops the
 * clock (in autoFocusPaused it locks the event instead of resuming); only a
 * userPaused state starts playback.
 */
export function getPlaybackTogglePlan(mode: PlaybackMode): PlaybackTogglePlan {
  const nextMode = transitionPlaybackMode(mode, 'toggle');
  return { nextMode, timelineCommand: nextMode === 'playing' ? 'play' : 'pause' };
}
