import type { HistoryEvent } from '../types/historyAtlas';
import { dateToDayIndex, type PlaybackSpeed } from './time';

/** City-level zoom used when playback reaches a historical event. */
export const EVENT_FOCUS_ZOOM = 7;
/** Base timing at 1x playback. Both durations are divided by playback speed. */
export const EVENT_FOCUS_BASE_PAN_MS = 900;
export const EVENT_FOCUS_BASE_FLASH_CYCLE_MS = 420;
export const EVENT_FOCUS_FLASH_CYCLES = 2;
export const EVENT_FOCUS_DEFAULT_ENABLED = true;

export interface EventFocusTiming {
  panMs: number;
  flashCycleMs: number;
  flashCycles: number;
}

/**
 * Focus emphasis follows the selected playback speed: 4x is four times faster,
 * 0.25x is four times slower. Flash cycles stay at exactly two.
 */
export function getEventFocusTiming(speed: PlaybackSpeed): EventFocusTiming {
  return {
    panMs: Math.round(EVENT_FOCUS_BASE_PAN_MS / speed),
    flashCycleMs: Math.round(EVENT_FOCUS_BASE_FLASH_CYCLE_MS / speed),
    flashCycles: EVENT_FOCUS_FLASH_CYCLES,
  };
}

/**
 * Playback stops on the first event start date after the previous scan point,
 * up to and including the current committed day. An event already exactly on
 * the resume date does not re-trigger; same-day events prefer higher importance.
 */
export function findTriggeredEvent(
  events: readonly HistoryEvent[],
  afterDayIndex: number,
  throughDayIndex: number,
): HistoryEvent | null {
  if (!Number.isFinite(afterDayIndex) || !Number.isFinite(throughDayIndex)) return null;
  if (throughDayIndex <= afterDayIndex) return null;
  let best: HistoryEvent | null = null;
  let bestDay = Number.POSITIVE_INFINITY;
  for (const event of events) {
    const eventDay = dateToDayIndex(event.date_start);
    if (eventDay <= afterDayIndex || eventDay > throughDayIndex) continue;
    if (eventDay < bestDay || (eventDay === bestDay && best !== null && event.importance > best.importance)) {
      best = event;
      bestDay = eventDay;
    }
  }
  return best;
}
