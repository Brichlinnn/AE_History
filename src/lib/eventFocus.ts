import type { HistoryEvent } from '../types/historyAtlas';
import { dateToDayIndex, type PlaybackSpeed } from './time';

/** City-level zoom for a single event or a near-identical same-day group. */
export const EVENT_FOCUS_SINGLE_ZOOM = 7;
export const EVENT_FOCUS_NEAR_ZOOM = 8;
/** fitBounds padding (pixels on each side) and the zoom-in ceiling. */
export const EVENT_FOCUS_FIT_PADDING = 100;
export const EVENT_FOCUS_FIT_MAX_ZOOM = 8.5;
/** Same-day groups closer than this on both axes use city flyTo, not fitBounds. */
export const EVENT_FOCUS_NEAR_SPAN_DEG = 0.03;
/** Smallest bounding box handed to fitBounds, preventing same-city jitter. */
export const EVENT_FOCUS_MIN_FIT_SPAN_DEG = 0.08;
/** Wide (transatlantic) groups inside the regular atlas view use this overview fit. */
export const EVENT_FOCUS_WIDE_LON_SPAN_DEG = 60;
export const EVENT_FOCUS_WIDE_LAT_SPAN_DEG = 26;
export const EVENT_FOCUS_ATLANTIC_BOUNDS: [[number, number], [number, number]] = [
  [-129, 24],
  [4.5, 60],
];

/** Auto-focus animation bases at 1x. Durations are scaled by speed then clamped. */
export const EVENT_FOCUS_BASE_FLY_MS = 1000;
export const EVENT_FOCUS_BASE_FLASH_CYCLE_MS = 350;
export const EVENT_FOCUS_BASE_DWELL_MS = 600;
export const EVENT_FOCUS_FLY_RANGE_MS = [200, 1500] as const;
export const EVENT_FOCUS_FLASH_RANGE_MS = [120, 350] as const;
export const EVENT_FOCUS_DWELL_RANGE_MS = [200, 800] as const;
export const EVENT_FOCUS_FLASH_CYCLES = 2;
export const EVENT_FOCUS_DEFAULT_ENABLED = true;

export type AutoFocusPhase = 'idle' | 'flying' | 'flashing' | 'dwelling';

export interface EventFocusTiming {
  flyMs: number;
  flashCycleMs: number;
  flashCycles: number;
  dwellMs: number;
  totalMs: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * 1x: fly 1000ms + flash 350ms x2 + dwell 600ms = 2300ms.
 * At 4x: 250 + 2x120 + 200 = 690ms (clamps keep every phase perceptible).
 * At 0.25x: 1500 + 2x350 + 800 = 3000ms (clamps keep it from crawling).
 */
export function getEventFocusTiming(speed: PlaybackSpeed): EventFocusTiming {
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 1;
  const flyMs = clamp(Math.round(EVENT_FOCUS_BASE_FLY_MS / safeSpeed), ...EVENT_FOCUS_FLY_RANGE_MS);
  const flashCycleMs = clamp(
    Math.round(EVENT_FOCUS_BASE_FLASH_CYCLE_MS / safeSpeed),
    ...EVENT_FOCUS_FLASH_RANGE_MS,
  );
  const dwellMs = clamp(Math.round(EVENT_FOCUS_BASE_DWELL_MS / safeSpeed), ...EVENT_FOCUS_DWELL_RANGE_MS);
  const flashCycles = EVENT_FOCUS_FLASH_CYCLES;
  return { flyMs, flashCycleMs, flashCycles, dwellMs, totalMs: flyMs + flashCycleMs * flashCycles + dwellMs };
}

export interface AutoFocusSchedule {
  phases: Array<{ phase: 'flying' | 'flashing' | 'dwelling'; startsAtMs: number; endsAtMs: number }>;
  resumeAtMs: number;
  totalMs: number;
}

/**
 * Sequential emphasis cycle: fly → two flashes → dwell → auto-resume.
 * The app's timer chain follows these exact boundaries, and each timer also
 * carries a session token so a cancelled cycle can never resume playback.
 */
export function getAutoFocusSchedule(timing: EventFocusTiming): AutoFocusSchedule {
  const flyEnd = timing.flyMs;
  const flashEnd = flyEnd + timing.flashCycleMs * timing.flashCycles;
  const resumeAtMs = flashEnd + timing.dwellMs;
  return {
    phases: [
      { phase: 'flying', startsAtMs: 0, endsAtMs: flyEnd },
      { phase: 'flashing', startsAtMs: flyEnd, endsAtMs: flashEnd },
      { phase: 'dwelling', startsAtMs: flashEnd, endsAtMs: resumeAtMs },
    ],
    resumeAtMs,
    totalMs: resumeAtMs,
  };
}

/**
 * Natural-day trigger rule: the earliest unhandled event start date in
 * (afterDayIndex, throughDayIndex], returning *every* unhandled event on that
 * YYYY-MM-DD. Importance only picks the primary dossier event; it never drops
 * another event from the same day.
 */
export function findTriggeredEventGroup(
  events: readonly HistoryEvent[],
  afterDayIndex: number,
  throughDayIndex: number,
  handledEventIds?: ReadonlySet<string>,
): HistoryEvent[] {
  if (!Number.isFinite(afterDayIndex) || !Number.isFinite(throughDayIndex)) return [];
  if (throughDayIndex <= afterDayIndex) return [];
  let firstDate: string | null = null;
  let firstDay = Number.POSITIVE_INFINITY;
  for (const event of events) {
    if (handledEventIds?.has(event.id)) continue;
    const eventDay = dateToDayIndex(event.date_start);
    if (eventDay <= afterDayIndex || eventDay > throughDayIndex) continue;
    if (eventDay < firstDay || (eventDay === firstDay && firstDate !== null && event.date_start < firstDate)) {
      firstDay = eventDay;
      firstDate = event.date_start;
    }
  }
  if (firstDate === null) return [];
  return events.filter((event) => event.date_start === firstDate && !handledEventIds?.has(event.id));
}

/** Highest-importance member becomes the opened dossier; all members remain in the group. */
export function getPrimaryFocusEvent(events: readonly HistoryEvent[]): HistoryEvent | null {
  if (events.length === 0) return null;
  return [...events].sort(
    (a, b) =>
      b.importance - a.importance ||
      a.date_start.localeCompare(b.date_start) ||
      a.id.localeCompare(b.id),
  )[0];
}

export interface EventFocusCameraPlan {
  kind: 'fly' | 'fit';
  lat: number;
  lon: number;
  zoom?: number;
  bounds?: [[number, number], [number, number]];
  padding?: number;
  maxZoom?: number;
  reason: 'single' | 'same-city' | 'group' | 'atlantic-overview';
}

type LngLat = [number, number];

function expandToMinimumSpan(
  bounds: { west: number; east: number; south: number; north: number },
  minSpanDeg: number,
): { west: number; east: number; south: number; north: number } {
  const latSpan = bounds.north - bounds.south;
  const lonSpan = bounds.east - bounds.west;
  const latPad = Math.max(0, minSpanDeg - latSpan) / 2;
  const lonPad = Math.max(0, minSpanDeg - lonSpan) / 2;
  return {
    west: bounds.west - lonPad,
    east: bounds.east + lonPad,
    south: bounds.south - latPad,
    north: bounds.north + latPad,
  };
}

/**
 * Pure camera plan for one same-day group.
 * - single event: city flyTo (zoom 7)
 * - identical/very close coords: city flyTo (zoom 8) rather than a degenerate fit
 * - ordinary multi-city group: fitBounds with 100px padding, maxZoom 8.5 and a
 *   minimum 0.08° span
 * - wide transatlantic group inside the regular atlas: fit to the fixed
 *   Atlantic overview so the camera does not pull out to an awkward world view
 */
export function planEventGroupFocus(events: readonly HistoryEvent[]): EventFocusCameraPlan | null {
  if (events.length === 0) return null;
  if (events.length === 1) {
    const event = events[0];
    return { kind: 'fly', lat: event.lat, lon: event.lon, zoom: EVENT_FOCUS_SINGLE_ZOOM, reason: 'single' };
  }
  const lats = events.map((event) => event.lat);
  const lons = events.map((event) => event.lon);
  const south = Math.min(...lats);
  const north = Math.max(...lats);
  const west = Math.min(...lons);
  const east = Math.max(...lons);
  const centerLat = (south + north) / 2;
  const centerLon = (west + east) / 2;
  const latSpan = north - south;
  const lonSpan = east - west;

  if (latSpan < EVENT_FOCUS_NEAR_SPAN_DEG && lonSpan < EVENT_FOCUS_NEAR_SPAN_DEG) {
    return { kind: 'fly', lat: centerLat, lon: centerLon, zoom: EVENT_FOCUS_NEAR_ZOOM, reason: 'same-city' };
  }

  const insideAtlanticOverview = events.every(
    (event) =>
      event.lon >= EVENT_FOCUS_ATLANTIC_BOUNDS[0][0] &&
      event.lon <= EVENT_FOCUS_ATLANTIC_BOUNDS[1][0] &&
      event.lat >= EVENT_FOCUS_ATLANTIC_BOUNDS[0][1] &&
      event.lat <= EVENT_FOCUS_ATLANTIC_BOUNDS[1][1],
  );
  if (insideAtlanticOverview && (lonSpan >= EVENT_FOCUS_WIDE_LON_SPAN_DEG || latSpan >= EVENT_FOCUS_WIDE_LAT_SPAN_DEG)) {
    const overview = EVENT_FOCUS_ATLANTIC_BOUNDS;
    return {
      kind: 'fit',
      lat: (overview[0][1] + overview[1][1]) / 2,
      lon: (overview[0][0] + overview[1][0]) / 2,
      bounds: [[overview[0][0], overview[0][1]], [overview[1][0], overview[1][1]]],
      padding: EVENT_FOCUS_FIT_PADDING,
      maxZoom: EVENT_FOCUS_FIT_MAX_ZOOM,
      reason: 'atlantic-overview',
    };
  }

  const expanded = expandToMinimumSpan({ west, east, south, north }, EVENT_FOCUS_MIN_FIT_SPAN_DEG);
  return {
    kind: 'fit',
    lat: centerLat,
    lon: centerLon,
    bounds: [[expanded.west, expanded.south], [expanded.east, expanded.north]] as [LngLat, LngLat],
    padding: EVENT_FOCUS_FIT_PADDING,
    maxZoom: EVENT_FOCUS_FIT_MAX_ZOOM,
    reason: 'group',
  };
}
