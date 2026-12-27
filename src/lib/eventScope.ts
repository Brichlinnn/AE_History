import { CATEGORY_LABELS } from './format';
import {
  eventIntersectsWindow,
  eventMatchesStreamFilters,
  type StreamFilters,
} from './filtering';
import type { HistoryEvent } from '../types/historyAtlas';

export type StreamSortMode = 'importance-desc' | 'date-asc' | 'date-desc';

export const DEFAULT_STREAM_SORT: StreamSortMode = 'importance-desc';

export const STREAM_SORT_OPTIONS: ReadonlyArray<{ value: StreamSortMode; label: string }> = [
  { value: 'importance-desc', label: '重要度优先' },
  { value: 'date-asc', label: '时间升序（最早在前）' },
  { value: 'date-desc', label: '时间降序（最新在前）' },
];

/**
 * Country filtering is intentionally based on stable macro data groups, not
 * on the date-dependent historical name shown on cards and in dossiers.
 */
export const STREAM_COUNTRY_FILTER_OPTIONS: ReadonlyArray<{
  value: StreamFilters['country'];
  label: string;
}> = [
  { value: 'ALL', label: '全部国家 / 地区' },
  { value: 'UK', label: '英国及英属（按年代）' },
  { value: 'US', label: '美国及英属北美（按年代）' },
  { value: 'BOTH', label: '英美共有（跨大西洋）' },
  { value: 'OTHER', label: '其他（世界背景）' },
];

export function hasActiveStreamFilters(filters: StreamFilters): boolean {
  return filters.country !== 'ALL' || filters.category !== 'ALL' || filters.importance !== 'ALL';
}

export function formatStreamFilterSummary(filters: StreamFilters): string {
  const parts: string[] = [];
  if (filters.country !== 'ALL') {
    parts.push(
      STREAM_COUNTRY_FILTER_OPTIONS.find((option) => option.value === filters.country)?.label ??
        filters.country,
    );
  }
  if (filters.category !== 'ALL') parts.push(CATEGORY_LABELS[filters.category]);
  if (filters.importance !== 'ALL') parts.push(`重要度 ${filters.importance}`);
  return parts.join(' · ');
}

function compareStrings(a: string, b: string): number {
  return a.localeCompare(b);
}

/** Preferred comparator for the left list. It never affects playback order. */
export function compareStreamEvents(
  mode: StreamSortMode,
  a: HistoryEvent,
  b: HistoryEvent,
): number {
  if (mode !== 'importance-desc' && a.date_start !== b.date_start) {
    return mode === 'date-asc'
      ? compareStrings(a.date_start, b.date_start)
      : compareStrings(b.date_start, a.date_start);
  }
  if (a.importance !== b.importance) return b.importance - a.importance;
  if (a.date_start !== b.date_start) return compareStrings(a.date_start, b.date_start);
  const byTitle = compareStrings(a.title_en, b.title_en);
  return byTitle !== 0 ? byTitle : compareStrings(a.id, b.id);
}

export function sortStreamEvents(events: readonly HistoryEvent[], mode: StreamSortMode): HistoryEvent[] {
  return [...events].sort((a, b) => compareStreamEvents(mode, a, b));
}

/** S: all events matching the persistent filters across the full timeline. */
export function selectScopedEvents(events: readonly HistoryEvent[], filters: StreamFilters): HistoryEvent[] {
  return events.filter((event) => eventMatchesStreamFilters(event, filters));
}

/** T: the filtered scope intersected with the current natural-unit window. */
export function selectScopedWindowEvents(
  events: readonly HistoryEvent[],
  filters: StreamFilters,
  windowStart: string,
  windowEnd: string,
): HistoryEvent[] {
  return events.filter(
    (event) =>
      eventIntersectsWindow(event, windowStart, windowEnd) && eventMatchesStreamFilters(event, filters),
  );
}

export function getScopedEventDates(events: readonly HistoryEvent[], filters: StreamFilters): string[] {
  return [...new Set(selectScopedEvents(events, filters).map((event) => event.date_start))].sort();
}

export function previousScopedEventDate(dates: readonly string[], currentDate: string): string | null {
  for (let index = dates.length - 1; index >= 0; index -= 1) {
    if (dates[index] < currentDate) return dates[index];
  }
  return null;
}

export function nextScopedEventDate(dates: readonly string[], currentDate: string): string | null {
  return dates.find((date) => date > currentDate) ?? null;
}

export type StreamEmptyKind = 'window-empty' | 'filter-empty' | 'ready';

export function classifyStreamEmpty(rawWindowCount: number, scopedWindowCount: number): StreamEmptyKind {
  if (rawWindowCount === 0) return 'window-empty';
  if (scopedWindowCount === 0) return 'filter-empty';
  return 'ready';
}
