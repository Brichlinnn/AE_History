import { describe, expect, it } from 'vitest';
import { findTriggeredEventGroup } from '../../src/lib/eventFocus';
import {
  PLAYBACK_MODE_TEXT,
  getPlaybackMode,
  getPlaybackTogglePlan,
  transitionPlaybackMode,
  type PlaybackMode,
} from '../../src/lib/playbackState';
import { dateToDayIndex } from '../../src/lib/time';
import type { HistoryEvent } from '../../src/types/historyAtlas';

const MODES: PlaybackMode[] = ['playing', 'autoFocusPaused', 'userPaused'];

function eventAt(id: string, date_start: string): HistoryEvent {
  return {
    id,
    date_start,
    date_end: null,
    place_id: 'london',
    lat: 51.5074,
    lon: -0.1278,
    country: 'UK',
    title_zh: id,
    title_en: id,
    summary_zh: id,
    category: 'politics',
    importance: 4,
    source_url: `https://en.wikipedia.org/wiki/${id}`,
    source_title: id,
    source_status: 'seed',
  };
}

describe('three-state playback model', () => {
  it('derives playing / autoFocusPaused / userPaused from the clock and focus phase', () => {
    expect(getPlaybackMode(true, 'idle')).toBe('playing');
    for (const phase of ['flying', 'flashing', 'dwelling'] as const) {
      expect(getPlaybackMode(false, phase)).toBe('autoFocusPaused');
    }
    expect(getPlaybackMode(false, 'idle')).toBe('userPaused');
    expect(PLAYBACK_MODE_TEXT).toEqual({
      playing: '播放中',
      autoFocusPaused: '事件聚焦暂停中 · 即将继续',
      userPaused: '已手动暂停 · 当前事件锁定',
    });
  });

  it('a user toggle pauses playing and locks autoFocusPaused, but starts playback from userPaused', () => {
    expect(transitionPlaybackMode('playing', 'toggle')).toBe('userPaused');
    expect(transitionPlaybackMode('autoFocusPaused', 'toggle')).toBe('userPaused');
    expect(transitionPlaybackMode('userPaused', 'toggle')).toBe('playing');
    expect(getPlaybackTogglePlan('playing')).toEqual({ nextMode: 'userPaused', timelineCommand: 'pause' });
    expect(getPlaybackTogglePlan('autoFocusPaused')).toEqual({ nextMode: 'userPaused', timelineCommand: 'pause' });
    expect(getPlaybackTogglePlan('userPaused')).toEqual({ nextMode: 'playing', timelineCommand: 'play' });
  });

  it('only playing can enter autoFocusPaused; a stale auto-resume cannot escape userPaused', () => {
    expect(transitionPlaybackMode('playing', 'autoFocusStart')).toBe('autoFocusPaused');
    expect(transitionPlaybackMode('autoFocusPaused', 'autoFocusStart')).toBe('autoFocusPaused');
    expect(transitionPlaybackMode('userPaused', 'autoFocusStart')).toBe('userPaused');
    expect(transitionPlaybackMode('autoFocusPaused', 'autoFocusResume')).toBe('playing');
    expect(transitionPlaybackMode('playing', 'autoFocusResume')).toBe('playing');
    expect(transitionPlaybackMode('userPaused', 'autoFocusResume')).toBe('userPaused');
  });

  it('cancelling/closing focus locks auto-paused playback without pausing an active user run', () => {
    for (const action of ['autoFocusCancelled', 'focusDisabled'] as const) {
      expect(transitionPlaybackMode('autoFocusPaused', action)).toBe('userPaused');
      expect(transitionPlaybackMode('playing', action)).toBe('playing');
      expect(transitionPlaybackMode('userPaused', action)).toBe('userPaused');
    }
  });

  it('manual time navigation always leaves playback manually paused', () => {
    for (const mode of MODES) {
      expect(transitionPlaybackMode(mode, 'manualNavigation')).toBe('userPaused');
    }
  });

  it('lock then manual resume skips the handled event and reaches the next unhandled group once', () => {
    const events = [
      eventAt('first', '1700-05-12'),
      eventAt('second', '1701-10-09'),
      eventAt('second-b', '1701-10-09'),
      eventAt('third', '1702-03-08'),
    ];
    const handled = new Set<string>();
    let mode: PlaybackMode = 'playing';

    const firstGroup = findTriggeredEventGroup(
      events,
      dateToDayIndex('1700-01-01'),
      dateToDayIndex('1702-12-31'),
      handled,
    );
    expect(firstGroup.map((event) => event.id)).toEqual(['first']);
    mode = transitionPlaybackMode(mode, 'autoFocusStart');
    expect(mode).toBe('autoFocusPaused');
    for (const event of firstGroup) handled.add(event.id);

    // Space during autoFocusPaused cancels the system resume plan.
    mode = transitionPlaybackMode(mode, 'toggle');
    expect(mode).toBe('userPaused');
    expect(getPlaybackTogglePlan(mode).timelineCommand).toBe('play');
    expect(transitionPlaybackMode(mode, 'autoFocusResume')).toBe('userPaused'); // stale system callback cannot resume
    expect(transitionPlaybackMode(mode, 'autoFocusStart')).toBe('userPaused'); // no auto-focus while user-paused

    // Only the next explicit user play can continue.
    const resumePlan = getPlaybackTogglePlan(mode);
    expect(resumePlan).toEqual({ nextMode: 'playing', timelineCommand: 'play' });
    mode = resumePlan.nextMode;
    const afterLock = findTriggeredEventGroup(
      events,
      dateToDayIndex('1700-05-12'),
      dateToDayIndex('1702-12-31'),
      handled,
    );
    expect(afterLock.map((event) => event.id)).toEqual(['second', 'second-b']); // handled "first" never repeats
    for (const event of afterLock) handled.add(event.id);
    const afterNext = findTriggeredEventGroup(
      events,
      dateToDayIndex('1701-10-09'),
      dateToDayIndex('1702-12-31'),
      handled,
    );
    expect(afterNext.map((event) => event.id)).toEqual(['third']);
    expect(handled.size).toBe(3);
  });
});
