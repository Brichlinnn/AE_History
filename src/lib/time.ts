export const MIN_DATE = '1600-01-01';
export const MAX_DATE = '2025-12-31';
export const DEFAULT_DATE = '1700-01-01';
export const DAY_MS = 86_400_000;
export const DAYS_PER_YEAR = 365.2425;
export const MAX_FRAME_DELTA_SECONDS = 0.1;

export type Granularity = 'year' | 'month' | 'day';

export const GRANULARITY_OPTIONS: ReadonlyArray<{ value: Granularity; label: string; hint: string }> = [
  { value: 'year', label: '年', hint: '年粒度 · 自然年视窗' },
  { value: 'month', label: '月', hint: '月粒度 · 自然月视窗' },
  { value: 'day', label: '日', hint: '日粒度 · 单日视窗' },
];

export const GRANULARITY_HINTS: Record<Granularity, string> = {
  year: '年粒度 · 自然年视窗',
  month: '月粒度 · 自然月视窗',
  day: '日粒度 · 单日视窗',
};

export const GRANULARITY_UNIT_LABELS: Record<Granularity, string> = {
  year: '年/秒',
  month: '月/秒',
  day: '日/秒',
};

export const GRANULARITY_NAMES: Record<Granularity, string> = {
  year: '年',
  month: '月',
  day: '日',
};

export const SPEED_OPTIONS = [0.25, 1, 4] as const;
export type PlaybackSpeed = (typeof SPEED_OPTIONS)[number];

export const PRESET_YEARS = [1600, 1630, 1707, 1776, 1801, 1815, 1861, 1865, 1914, 1939, 1945, 1963, 2001, 2025] as const;

const MIN_EPOCH_DAY = Date.UTC(1600, 0, 1);

function parseIsoParts(dateString: string): [number, number, number] {
  const [year, month, day] = dateString.split('-').map(Number);
  return [year, month, day];
}

export function isValidIsoDate(dateString: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;
  const [year, month, day] = parseIsoParts(dateString);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function dateToDayIndex(dateString: string): number {
  const [year, month, day] = parseIsoParts(dateString);
  return Math.round((Date.UTC(year, month - 1, day) - MIN_EPOCH_DAY) / DAY_MS);
}

export function dateToOrdinal(dateString: string): number {
  const [year, month, day] = parseIsoParts(dateString);
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
}

export function dayIndexToDate(dayIndex: number): string {
  const date = new Date(MIN_EPOCH_DAY + Math.round(dayIndex) * DAY_MS);
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const TOTAL_DAYS = dateToDayIndex(MAX_DATE) + 1;
export const MAX_DAY_INDEX = TOTAL_DAYS - 1;
export const DEFAULT_DAY_INDEX = dateToDayIndex(DEFAULT_DATE);

export interface TimelineWindow {
  startDayIndex: number;
  endDayIndex: number;
  startDate: string;
  endDate: string;
  windowDays: number;
}

export function clampDayIndex(dayIndex: number): number {
  if (!Number.isFinite(dayIndex)) return 0;
  return Math.min(MAX_DAY_INDEX, Math.max(0, Math.round(dayIndex)));
}

export function clampDayPosition(dayPosition: number): number {
  if (!Number.isFinite(dayPosition)) return 0;
  return Math.min(MAX_DAY_INDEX, Math.max(0, dayPosition));
}

function isoFromParts(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function clampIsoDate(dateString: string): string {
  if (dateString < MIN_DATE) return MIN_DATE;
  if (dateString > MAX_DATE) return MAX_DATE;
  return dateString;
}

/**
 * Natural-unit windows are inclusive UTC calendar dates containing the anchor.
 * A year is YYYY-01-01..YYYY-12-31 (leap years therefore have 366 days), a
 * month is the real calendar month (28/29/30/31 days), and a day is one date.
 */
export function getTimelineWindow(dayIndex: number, granularity: Granularity): TimelineWindow {
  const anchor = dayIndexToDate(clampDayIndex(dayIndex));
  const [year, month] = parseIsoParts(anchor);
  const startDate = granularity === 'year'
    ? isoFromParts(year, 1, 1)
    : granularity === 'month'
      ? isoFromParts(year, month, 1)
      : anchor;
  const endDate = granularity === 'year'
    ? isoFromParts(year, 12, 31)
    : granularity === 'month'
      ? isoFromParts(year, month, daysInMonth(year, month))
      : anchor;
  const startDayIndex = dateToDayIndex(startDate);
  const endDayIndex = dateToDayIndex(endDate);
  return {
    startDayIndex,
    endDayIndex,
    startDate,
    endDate,
    windowDays: endDayIndex - startDayIndex + 1,
  };
}

/** Snap a date to the start of the requested natural unit (day keeps its date). */
export function snapIsoDateToNaturalUnit(dateString: string, granularity: Granularity): string {
  const clamped = clampIsoDate(isValidIsoDate(dateString) ? dateString : DEFAULT_DATE);
  const [year, month, day] = parseIsoParts(clamped);
  if (granularity === 'year') return isoFromParts(year, 1, 1);
  if (granularity === 'month') return isoFromParts(year, month, 1);
  return isoFromParts(year, month, day);
}

export function snapDayIndexToNaturalUnit(dayIndex: number, granularity: Granularity): number {
  return dateToDayIndex(snapIsoDateToNaturalUnit(dayIndexToDate(clampDayIndex(dayIndex)), granularity));
}

/** Day count in the natural unit containing `dayIndex`. */
export function naturalUnitDayCount(dayIndex: number, granularity: Granularity): number {
  return getTimelineWindow(dayIndex, granularity).windowDays;
}

/**
 * Advance a continuous day position using the current natural unit as the
 * speed basis: 1x = one natural year/month/day per second (multiplied by
 * 0.25x / 1x / 4x). Crossing units consumes only the remaining fraction of the
 * previous unit, so a month-speed step is always one natural month per second
 * independent of 28/29/30/31-day lengths. UTC day indexes avoid local DST
 * drift. One frame is capped at 100ms to prevent jumps after pause/background/
 * window blur; it never wraps or passes 2025-12-31.
 */
export function advanceTimelinePosition(
  dayPosition: number,
  elapsedSeconds: number,
  speed: PlaybackSpeed,
  granularity: Granularity,
): number {
  let position = clampDayPosition(dayPosition);
  const seconds = Number.isFinite(elapsedSeconds)
    ? Math.min(Math.max(elapsedSeconds, 0), MAX_FRAME_DELTA_SECONDS)
    : 0;
  if (seconds <= 0 || !Number.isFinite(speed) || speed <= 0) return position;
  let remainingUnits = seconds * speed;
  let guard = 0;
  while (remainingUnits > 1e-12 && position < MAX_DAY_INDEX && guard < 32) {
    guard += 1;
    const unitDay = clampDayIndex(Math.floor(position + 1e-9));
    const window = getTimelineWindow(unitDay, granularity);
    const unitEndExclusive = window.endDayIndex + 1;
    const unitLength = window.windowDays;
    const daysRemaining = unitEndExclusive - position;
    if (daysRemaining <= 1e-9) {
      // At the exact next-unit boundary floor() already selects that new
      // unit; this is a floating-point safety net only.
      position = Math.min(unitEndExclusive, MAX_DAY_INDEX);
      continue;
    }
    const unitsRemaining = daysRemaining / unitLength;
    const consume = Math.min(remainingUnits, unitsRemaining);
    position = Math.min(MAX_DAY_INDEX, position + consume * unitLength);
    remainingUnits -= consume;
    if (position >= MAX_DAY_INDEX) return MAX_DAY_INDEX;
    if (consume >= unitsRemaining - 1e-12) position = Math.min(position, unitEndExclusive);
  }
  return clampDayPosition(position);
}

/** Localizable big-badge text: 1630 / 1630年3月 / 1630年3月15日. */
export function formatAnchorDateZh(dateString: string, granularity: Granularity): string {
  const [year, month, day] = parseIsoParts(dateString);
  if (granularity === 'year') return String(year);
  if (granularity === 'month') return `${year}年${month}月`;
  return `${year}年${month}月${day}日`;
}

export function formatIsoDateZh(dateString: string): string {
  const [year, month, day] = parseIsoParts(dateString);
  return `${year}年${month}月${day}日`;
}

export function formatYearMonthDay(dateString: string): { year: string; monthDay: string } {
  const [year, month, day] = parseIsoParts(dateString);
  return { year: String(year), monthDay: `${month}月${day}日` };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function shiftIsoDateByYears(dateString: string, deltaYears: number): string {
  const [year, month, day] = parseIsoParts(dateString);
  const targetYear = Math.min(2025, Math.max(1600, year + deltaYears));
  const clampedDay = Math.min(day, daysInMonth(targetYear, month));
  const yearText = String(targetYear).padStart(4, '0');
  const monthText = String(month).padStart(2, '0');
  const dayText = String(clampedDay).padStart(2, '0');
  const candidate = `${yearText}-${monthText}-${dayText}`;
  if (candidate < MIN_DATE) return MIN_DATE;
  if (candidate > MAX_DATE) return MAX_DATE;
  return candidate;
}

export function presetDateForYear(year: number): string {
  return `${String(year).padStart(4, '0')}-01-01`;
}

export function dateRangeText(startDate: string, endDate: string): string {
  return `${startDate} 至 ${endDate}`;
}
