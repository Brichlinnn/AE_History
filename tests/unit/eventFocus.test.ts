import { describe, expect, it } from 'vitest';
import {
  EVENT_FOCUS_ATLANTIC_BOUNDS,
  EVENT_FOCUS_BASE_DWELL_MS,
  EVENT_FOCUS_BASE_FLASH_CYCLE_MS,
  EVENT_FOCUS_BASE_FLY_MS,
  EVENT_FOCUS_FIT_MAX_ZOOM,
  EVENT_FOCUS_FIT_PADDING,
  EVENT_FOCUS_FLASH_CYCLES,
  EVENT_FOCUS_MIN_FIT_SPAN_DEG,
  EVENT_FOCUS_NEAR_SPAN_DEG,
  EVENT_FOCUS_NEAR_ZOOM,
  EVENT_FOCUS_SINGLE_ZOOM,
  findTriggeredEventGroup,
  getAutoFocusSchedule,
  getEventFocusTiming,
  getPrimaryFocusEvent,
  planEventGroupFocus,
} from '../../src/lib/eventFocus';
import { dateToDayIndex, type PlaybackSpeed } from '../../src/lib/time';
import type { HistoryEvent } from '../../src/types/historyAtlas';

function eventAt(
  id: string,
  date_start: string,
  importance: HistoryEvent['importance'],
  lat = 51.5074,
  lon = -0.1278,
  place_id = 'london',
): HistoryEvent {
  return {
    id,
    date_start,
    date_end: null,
    place_id,
    lat,
    lon,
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

function day(date: string): number {
  return dateToDayIndex(date);
}

describe('event focus timing and schedule', () => {
  it('uses the 1x bases and adds fly + two flashes + dwell to the resume time', () => {
    expect(EVENT_FOCUS_BASE_FLY_MS).toBe(1000);
    expect(EVENT_FOCUS_BASE_FLASH_CYCLE_MS).toBe(350);
    expect(EVENT_FOCUS_BASE_DWELL_MS).toBe(600);
    expect(EVENT_FOCUS_FLASH_CYCLES).toBe(2);
    expect(getEventFocusTiming(1)).toEqual({
      flyMs: 1000,
      flashCycleMs: 350,
      dwellMs: 600,
      flashCycles: 2,
      totalMs: 2300,
    });
    const schedule = getAutoFocusSchedule(getEventFocusTiming(1));
    expect(schedule.phases).toEqual([
      { phase: 'flying', startsAtMs: 0, endsAtMs: 1000 },
      { phase: 'flashing', startsAtMs: 1000, endsAtMs: 1700 },
      { phase: 'dwelling', startsAtMs: 1700, endsAtMs: 2300 },
    ]);
    expect(schedule.resumeAtMs).toBe(2300);
    expect(schedule.totalMs).toBe(2300);
  });

  it('scales with speed and clamps every phase at 4x and 0.25x', () => {
    expect(getEventFocusTiming(4)).toEqual({
      flyMs: 250,
      flashCycleMs: 120,
      dwellMs: 200,
      flashCycles: 2,
      totalMs: 690,
    });
    expect(getEventFocusTiming(0.25)).toEqual({
      flyMs: 1500,
      flashCycleMs: 350,
      dwellMs: 800,
      flashCycles: 2,
      totalMs: 3000,
    });
    expect(getAutoFocusSchedule(getEventFocusTiming(4)).resumeAtMs).toBe(690);
    expect(getAutoFocusSchedule(getEventFocusTiming(0.25)).resumeAtMs).toBe(3000);
  });

  it('clamps beyond the offered speeds and falls back to 1x for invalid values', () => {
    expect(getEventFocusTiming(8 as PlaybackSpeed)).toMatchObject({
      flyMs: 200,
      flashCycleMs: 120,
      dwellMs: 200,
      totalMs: 640,
    });
    expect(getEventFocusTiming(0.1 as PlaybackSpeed)).toMatchObject({
      flyMs: 1500,
      flashCycleMs: 350,
      dwellMs: 800,
      totalMs: 3000,
    });
    expect(getEventFocusTiming(0 as PlaybackSpeed)).toEqual(getEventFocusTiming(1));
    expect(getEventFocusTiming(-2 as PlaybackSpeed)).toEqual(getEventFocusTiming(1));
  });
});

describe('natural-day groups, importance and handledEventIds', () => {
  const events = [
    eventAt('may-minor', '1700-05-12', 3),
    eventAt('may-major', '1700-05-12', 5),
    eventAt('october', '1701-10-09', 4),
    eventAt('next-year', '1702-03-08', 4),
  ];

  it('returns all events on the earliest day and picks only the primary by importance', () => {
    const group = findTriggeredEventGroup(events, day('1700-01-01'), day('1701-12-31'));
    expect(group.map((event) => event.id)).toEqual(['may-minor', 'may-major']);
    expect(getPrimaryFocusEvent(group)?.id).toBe('may-major');
    expect(getPrimaryFocusEvent([...group].reverse())?.id).toBe('may-major');
    expect(getPrimaryFocusEvent([])).toBeNull();
  });

  it('skips handled ids and drives a non-repeating auto-resume loop', () => {
    const handled = new Set<string>();
    let after = day('1700-01-01');
    const through = day('2025-12-31');
    const visited: Array<{ date: string; primary: string; members: string[] }> = [];
    for (let cycle = 0; cycle < 3; cycle += 1) {
      const group = findTriggeredEventGroup(events, after, through, handled);
      const primary = getPrimaryFocusEvent(group);
      expect(primary).not.toBeNull();
      visited.push({
        date: group[0].date_start,
        primary: primary?.id ?? '',
        members: group.map((event) => event.id).sort(),
      });
      // App records every member before arming emphasis/auto-resume timers.
      for (const event of group) handled.add(event.id);
      // Resume from the event day: handled members cannot fire again.
      const resumedGroup = findTriggeredEventGroup(events, day(group[0].date_start), through, handled);
      if (cycle < 2) expect(resumedGroup[0].id).toBe(cycle === 0 ? 'october' : 'next-year');
      else expect(resumedGroup).toEqual([]);
      after = day(group[0].date_start);
    }
    expect(visited).toEqual([
      { date: '1700-05-12', primary: 'may-major', members: ['may-major', 'may-minor'] },
      { date: '1701-10-09', primary: 'october', members: ['october'] },
      { date: '1702-03-08', primary: 'next-year', members: ['next-year'] },
    ]);
    expect(handled.size).toBe(4);
    expect(findTriggeredEventGroup(events, after, through, handled)).toEqual([]);
    // A wider rescan with handled ids skips every completed group; without the
    // handled set the same natural day would be eligible again.
    expect(findTriggeredEventGroup(events, day('1700-01-01'), through, handled)).toEqual([]);
    expect(findTriggeredEventGroup(events, day('1700-01-01'), through)[0].id).toBe('may-minor');
  });

  it('does not skip a lower-importance same-day member when only the primary was handled', () => {
    const handled = new Set(['may-major']);
    const group = findTriggeredEventGroup(events, day('1700-01-01'), day('1700-12-31'), handled);
    expect(group.map((event) => event.id)).toEqual(['may-minor']);
  });

  it('returns no group for non-advancing, invalid or exhausted ranges', () => {
    expect(findTriggeredEventGroup(events, day('1700-05-12'), day('1700-05-12'))).toEqual([]);
    expect(findTriggeredEventGroup(events, day('1700-05-12') + 20, day('1700-05-12') + 10)).toEqual([]);
    expect(findTriggeredEventGroup([], 0, 100)).toEqual([]);
    expect(findTriggeredEventGroup(events, Number.NaN, 100)).toEqual([]);
    expect(findTriggeredEventGroup(events, day('2025-12-31'), day('2025-12-31') + 1)).toEqual([]);
  });
});

describe('same-day camera plan: fitBounds guards and same-coordinate flyTo fallback', () => {
  const gettysburgA = eventAt('gettysburg-address', '1863-11-19', 5, 39.8309, -77.2311, 'gettysburg');
  const gettysburgB = eventAt('gettysburg-cemetery-dedicated', '1863-11-19', 4, 39.8309, -77.2311, 'gettysburg');

  it('uses city flyTo for a single event at zoom 7', () => {
    expect(planEventGroupFocus([gettysburgA])).toEqual({
      kind: 'fly',
      lat: 39.8309,
      lon: -77.2311,
      zoom: EVENT_FOCUS_SINGLE_ZOOM,
      reason: 'single',
    });
    expect(EVENT_FOCUS_SINGLE_ZOOM).toBe(7);
  });

  it('falls back to city flyTo (zoom 8) for identical or very close coords', () => {
    const identical = planEventGroupFocus([gettysburgA, gettysburgB]);
    expect(identical?.kind).toBe('fly');
    expect(identical?.zoom).toBe(EVENT_FOCUS_NEAR_ZOOM);
    expect(identical?.reason).toBe('same-city');
    expect(identical?.bounds).toBeUndefined();
    expect(identical?.lat).toBeCloseTo(39.8309, 5);
    expect(identical?.lon).toBeCloseTo(-77.2311, 5);

    const nearA = eventAt('near-a', '1900-01-01', 4, 39.83, -77.23);
    const nearB = eventAt('near-b', '1900-01-01', 3, 39.835, -77.225);
    expect(39.835 - 39.83).toBeLessThan(EVENT_FOCUS_NEAR_SPAN_DEG);
    expect(-77.225 - -77.23).toBeLessThan(EVENT_FOCUS_NEAR_SPAN_DEG);
    const near = planEventGroupFocus([nearA, nearB]);
    expect(near).toMatchObject({ kind: 'fly', zoom: EVENT_FOCUS_NEAR_ZOOM, reason: 'same-city' });
    expect(near?.lat).toBeCloseTo(39.8325, 5);
    expect(near?.lon).toBeCloseTo(-77.2275, 5);
  });

  it('fits all same-day points with padding, maxZoom and an expanded minimum span', () => {
    const philadelphia = eventAt('philadelphia', '1776-07-04', 5, 39.9526, -75.1652, 'philadelphia');
    const newYork = eventAt('new-york', '1776-07-04', 4, 40.7128, -74.006, 'new-york');
    const plan = planEventGroupFocus([philadelphia, newYork]);
    expect(plan?.kind).toBe('fit');
    expect(plan?.reason).toBe('group');
    expect(plan?.padding).toBe(EVENT_FOCUS_FIT_PADDING);
    expect(EVENT_FOCUS_FIT_PADDING).toBeGreaterThanOrEqual(80);
    expect(EVENT_FOCUS_FIT_PADDING).toBeLessThanOrEqual(120);
    expect(plan?.maxZoom).toBe(EVENT_FOCUS_FIT_MAX_ZOOM);
    expect(EVENT_FOCUS_FIT_MAX_ZOOM).toBeLessThanOrEqual(9);
    expect(plan?.bounds).toBeDefined();
    const [[west, south], [east, north]] = plan!.bounds!;
    expect(west).toBeLessThanOrEqual(-75.1652);
    expect(east).toBeGreaterThanOrEqual(-74.006);
    expect(south).toBeLessThanOrEqual(39.9526);
    expect(north).toBeGreaterThanOrEqual(40.7128);
    expect(plan?.lat).toBeCloseTo((south + north) / 2, 5);
    expect(plan?.lon).toBeCloseTo((west + east) / 2, 5);

    const tinyA = eventAt('tiny-a', '1900-01-01', 4, 51.5, -0.13);
    const tinyB = eventAt('tiny-b', '1900-01-01', 3, 51.54, -0.13);
    const tiny = planEventGroupFocus([tinyA, tinyB]);
    expect(tiny?.kind).toBe('fit');
    expect(tiny?.bounds![1][1] - tiny?.bounds![0][1]).toBeGreaterThanOrEqual(EVENT_FOCUS_MIN_FIT_SPAN_DEG - 1e-9);
    expect(tiny?.bounds![1][0] - tiny?.bounds![0][0]).toBeGreaterThanOrEqual(EVENT_FOCUS_MIN_FIT_SPAN_DEG - 1e-9);
  });

  it('uses the bounded Atlantic overview for a wide transatlantic group', () => {
    const london = eventAt('london', '1945-01-01', 5, 51.5074, -0.1278, 'london');
    const newYork = eventAt('new-york', '1945-01-01', 4, 40.7128, -74.006, 'new-york');
    const plan = planEventGroupFocus([london, newYork]);
    expect(plan).toMatchObject({
      kind: 'fit',
      reason: 'atlantic-overview',
      bounds: EVENT_FOCUS_ATLANTIC_BOUNDS,
      padding: EVENT_FOCUS_FIT_PADDING,
      maxZoom: EVENT_FOCUS_FIT_MAX_ZOOM,
    });
    const [[west, south], [east, north]] = plan!.bounds!;
    for (const event of [london, newYork]) {
      expect(event.lon).toBeGreaterThanOrEqual(west);
      expect(event.lon).toBeLessThanOrEqual(east);
      expect(event.lat).toBeGreaterThanOrEqual(south);
      expect(event.lat).toBeLessThanOrEqual(north);
    }
  });

  it('returns null for an empty group', () => {
    expect(planEventGroupFocus([])).toBeNull();
  });
});
