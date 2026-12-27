import { describe, expect, it } from 'vitest';
import { ALL_STREAM_FILTERS, type StreamFilters } from '../../src/lib/filtering';
import {
  DEFAULT_STREAM_SORT,
  STREAM_COUNTRY_FILTER_OPTIONS,
  STREAM_SORT_OPTIONS,
  classifyStreamEmpty,
  compareStreamEvents,
  formatStreamFilterSummary,
  getScopedEventDates,
  hasActiveStreamFilters,
  nextScopedEventDate,
  previousScopedEventDate,
  selectScopedEvents,
  selectScopedWindowEvents,
  sortStreamEvents,
  type StreamSortMode,
} from '../../src/lib/eventScope';
import type { HistoryEvent } from '../../src/types/historyAtlas';

function makeEvent(
  overrides: Partial<HistoryEvent> & Pick<HistoryEvent, 'id' | 'date_start' | 'country' | 'importance'>,
): HistoryEvent {
  return {
    date_end: null,
    place_id: 'london',
    lat: 51.5,
    lon: -0.12,
    title_zh: '事件标题',
    title_en: overrides.id,
    summary_zh: '摘要',
    category: 'politics',
    source_url: 'https://example.org',
    source_title: 'Source',
    source_status: 'seed',
    ...overrides,
  };
}

const events = [
  makeEvent({ id: 'uk-high-later', date_start: '1776-12-01', country: 'UK', importance: 5, category: 'war' }),
  makeEvent({ id: 'us-high', date_start: '1776-07-04', country: 'US', importance: 5, category: 'politics' }),
  makeEvent({ id: 'other-high', date_start: '1776-07-04', country: 'OTHER', importance: 5, category: 'exploration' }),
  makeEvent({ id: 'uk-low-early', date_start: '1776-01-10', country: 'UK', importance: 3, category: 'war' }),
  makeEvent({ id: 'both-mid', date_start: '1776-01-10', country: 'BOTH', importance: 4, category: 'politics' }),
  makeEvent({ id: 'us-outside', date_start: '1775-04-19', country: 'US', importance: 4, category: 'war' }),
];

describe('unified left-panel event scope', () => {
  it('ALL includes OTHER; country macro identity is stable metadata', () => {
    expect(STREAM_COUNTRY_FILTER_OPTIONS.map((option) => option.value)).toEqual([
      'ALL',
      'UK',
      'US',
      'BOTH',
      'OTHER',
    ]);
    expect(selectScopedEvents(events, ALL_STREAM_FILTERS).map((event) => event.id)).toEqual(events.map((event) => event.id));
    expect(selectScopedEvents(events, ALL_STREAM_FILTERS).some((event) => event.country === 'OTHER')).toBe(true);
    expect(STREAM_COUNTRY_FILTER_OPTIONS.find((option) => option.value === 'UK')?.label).toBe('英国及英属（按年代）');
    expect(STREAM_COUNTRY_FILTER_OPTIONS.find((option) => option.value === 'US')?.label).toBe('美国及英属北美（按年代）');
    expect(STREAM_COUNTRY_FILTER_OPTIONS.find((option) => option.value === 'OTHER')?.label).toBe('其他（世界背景）');
  });

  it('applies country/category/importance as AND and intersects the same predicate with the natural window', () => {
    const filters: StreamFilters = { country: 'UK', category: 'war', importance: 'ALL' };
    expect(selectScopedEvents(events, filters).map((event) => event.id)).toEqual(['uk-high-later', 'uk-low-early']);
    expect(selectScopedWindowEvents(events, filters, '1776-01-01', '1776-12-31').map((event) => event.id)).toEqual([
      'uk-high-later',
      'uk-low-early',
    ]);
    expect(selectScopedWindowEvents(events, filters, '1776-01-01', '1776-01-31').map((event) => event.id)).toEqual([
      'uk-low-early',
    ]);
    expect(hasActiveStreamFilters(ALL_STREAM_FILTERS)).toBe(false);
    expect(hasActiveStreamFilters(filters)).toBe(true);
    expect(formatStreamFilterSummary(filters)).toBe('英国及英属（按年代） · 战争');
    expect(formatStreamFilterSummary({ country: 'OTHER', category: 'ALL', importance: 5 })).toBe(
      '其他（世界背景） · 重要度 5',
    );
  });

  it('sorts only the list copy: importance default, date ascending/descending with stable tie breakers', () => {
    expect(DEFAULT_STREAM_SORT).toBe('importance-desc');
    expect(STREAM_SORT_OPTIONS.map((option) => option.value)).toEqual([
      'importance-desc',
      'date-asc',
      'date-desc',
    ]);
    const originalIds = events.map((event) => event.id);
    const byImportance = sortStreamEvents(events, 'importance-desc').map((event) => event.id);
    expect(byImportance).toEqual(['other-high', 'us-high', 'uk-high-later', 'us-outside', 'both-mid', 'uk-low-early']);
    expect(sortStreamEvents(events, 'date-asc').map((event) => event.id)).toEqual([
      'us-outside',
      'both-mid',
      'uk-low-early',
      'other-high',
      'us-high',
      'uk-high-later',
    ]);
    expect(sortStreamEvents(events, 'date-desc').map((event) => event.id)).toEqual([
      'uk-high-later',
      'other-high',
      'us-high',
      'both-mid',
      'uk-low-early',
      'us-outside',
    ]);
    const modes: StreamSortMode[] = ['importance-desc', 'date-asc', 'date-desc'];
    for (const mode of modes) {
      expect(compareStreamEvents(mode, events[0], events[0])).toBe(0);
      expect(sortStreamEvents(events, mode)).toHaveLength(events.length);
    }
    expect(events.map((event) => event.id)).toEqual(originalIds);
  });

  it('derives adjacent event dates from the filtered full timeline, treating same-day events as one date', () => {
    const allDates = getScopedEventDates(events, ALL_STREAM_FILTERS);
    expect(allDates).toEqual(['1775-04-19', '1776-01-10', '1776-07-04', '1776-12-01']);
    expect(previousScopedEventDate(allDates, '1776-07-04')).toBe('1776-01-10');
    expect(nextScopedEventDate(allDates, '1776-07-04')).toBe('1776-12-01');
    expect(previousScopedEventDate(allDates, '1776-01-10')).toBe('1775-04-19');
    expect(nextScopedEventDate(allDates, '1776-12-01')).toBeNull();
    const ukDates = getScopedEventDates(events, { country: 'UK', category: 'ALL', importance: 'ALL' });
    expect(ukDates).toEqual(['1776-01-10', '1776-12-01']);
    expect(nextScopedEventDate(ukDates, '1776-01-10')).toBe('1776-12-01');
    expect(previousScopedEventDate(ukDates, '1776-01-10')).toBeNull();
  });

  it('keeps true window-empty distinct from filter-empty', () => {
    expect(classifyStreamEmpty(0, 0)).toBe('window-empty');
    expect(classifyStreamEmpty(3, 0)).toBe('filter-empty');
    expect(classifyStreamEmpty(3, 2)).toBe('ready');
    expect(classifyStreamEmpty(1, 1)).toBe('ready');
  });
});
