import { describe, expect, it } from 'vitest';
import {
  EVENT_FOCUS_BASE_FLASH_CYCLE_MS,
  EVENT_FOCUS_BASE_PAN_MS,
  EVENT_FOCUS_FLASH_CYCLES,
  EVENT_FOCUS_ZOOM,
  findTriggeredEvent,
  getEventFocusTiming,
} from '../../src/lib/eventFocus';
import { dateToDayIndex } from '../../src/lib/time';
import type { HistoryEvent } from '../../src/types/historyAtlas';

function eventAt(id: string, date_start: string, importance: HistoryEvent['importance']): HistoryEvent {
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
    importance,
    source_url: `https://en.wikipedia.org/wiki/${id}`,
    source_title: id,
    source_status: 'seed',
  };
}

describe('event focus timing', () => {
  it('uses the base 1x pan/flash rhythm and keeps exactly two flashes', () => {
    expect(EVENT_FOCUS_BASE_PAN_MS).toBe(900);
    expect(EVENT_FOCUS_BASE_FLASH_CYCLE_MS).toBe(420);
    expect(EVENT_FOCUS_FLASH_CYCLES).toBe(2);
    expect(EVENT_FOCUS_ZOOM).toBeGreaterThan(6);
    expect(getEventFocusTiming(1)).toEqual({ panMs: 900, flashCycleMs: 420, flashCycles: 2 });
  });

  it('scales both pan and flash durations in inverse proportion to playback speed', () => {
    expect(getEventFocusTiming(4)).toEqual({ panMs: 225, flashCycleMs: 105, flashCycles: 2 });
    expect(getEventFocusTiming(0.25)).toEqual({ panMs: 3600, flashCycleMs: 1680, flashCycles: 2 });
    const timing1x = getEventFocusTiming(1);
    const timing4x = getEventFocusTiming(4);
    const timingQuarter = getEventFocusTiming(0.25);
    expect(timing1x.panMs / timing4x.panMs).toBe(4);
    expect(timing1x.panMs / timingQuarter.panMs).toBe(0.25);
    expect(timing1x.flashCycleMs / timing4x.flashCycleMs).toBe(4);
    expect(timing1x.flashCycleMs / timingQuarter.flashCycleMs).toBe(0.25);
  });
});

describe('triggering the next historical event during playback', () => {
  const events = [
    eventAt('may', '1700-05-12', 4),
    eventAt('tie-major', '1701-10-09', 5),
    eventAt('tie-minor', '1701-10-09', 3),
    eventAt('next-year', '1702-03-08', 4),
  ];

  it('finds the first event start date in the traversed interval', () => {
    const start = dateToDayIndex('1700-01-01');
    const end = dateToDayIndex('1701-12-31');
    expect(findTriggeredEvent(events, start, end)?.id).toBe('may');
  });

  it('does not retrigger an event exactly on the resume date, but finds a later event', () => {
    const mayDay = dateToDayIndex('1700-05-12');
    expect(findTriggeredEvent(events, mayDay, mayDay + 30)).toBeNull();
    expect(findTriggeredEvent(events, mayDay, mayDay + 600)?.id).toBe('tie-major');
  });

  it('prefers importance when two events start on the same day', () => {
    const after = dateToDayIndex('1701-10-01');
    const through = dateToDayIndex('1701-10-15');
    expect(findTriggeredEvent(events, after, through)?.id).toBe('tie-major');
    expect(findTriggeredEvent([...events].reverse(), after, through)?.id).toBe('tie-major');
  });

  it('returns null for non-advancing, invalid or empty ranges', () => {
    const day = dateToDayIndex('1700-05-12');
    expect(findTriggeredEvent(events, day, day)).toBeNull();
    expect(findTriggeredEvent(events, day + 20, day + 10)).toBeNull();
    expect(findTriggeredEvent([], 0, 100)).toBeNull();
    expect(findTriggeredEvent(events, Number.NaN, 100)).toBeNull();
  });
});
