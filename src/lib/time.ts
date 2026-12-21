export const MIN_DATE = '1600-01-01';
export const MAX_DATE = '2025-12-31';
export const DEFAULT_DATE = '1700-01-01';
export const DAY_MS = 86_400_000;
export const DAYS_PER_YEAR = 365.2425;

export const GRANULARITY_WINDOW_DAYS = {
  year: 365,
  month: 30,
  day: 1,
} as const;

export type Granularity = keyof typeof GRANULARITY_WINDOW_DAYS;

export const GRANULARITY_OPTIONS: ReadonlyArray<{ value: Granularity; label: string; hint: string }> = [
  { value: 'year', label: '年', hint: '365 天窗口' },
  { value: 'month', label: '月', hint: '30 天窗口' },
  { value: 'day', label: '日', hint: '1 天窗口' },
];

export const SPEED_OPTIONS = [0.25, 1, 4] as const;
export type PlaybackSpeed = (typeof SPEED_OPTIONS)[number];

export const PRESET_YEARS = [1600, 1707, 1776, 1801, 1815, 1861, 1865, 1914, 1939, 1945, 1963, 2001, 2025] as const;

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

export function getTimelineWindow(dayIndex: number, granularity: Granularity): TimelineWindow {
  const startDayIndex = clampDayIndex(dayIndex);
  const requestedDays = GRANULARITY_WINDOW_DAYS[granularity];
  const endDayIndex = Math.min(MAX_DAY_INDEX, startDayIndex + requestedDays - 1);
  return {
    startDayIndex,
    endDayIndex,
    startDate: dayIndexToDate(startDayIndex),
    endDate: dayIndexToDate(endDayIndex),
    windowDays: endDayIndex - startDayIndex + 1,
  };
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
