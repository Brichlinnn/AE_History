import { describe, expect, it } from 'vitest';
import {
  ALL_STREAM_FILTERS,
  compareByImportance,
  eventIntersectsWindow,
  filterStreamEvents,
  getPlaceEventCounts,
  normalizeSearchText,
  searchAtlas,
  selectPlaceEvents,
  selectStreamEvents,
  selectWindowEvents,
} from '../../src/lib/filtering';
import type { HistoryEvent, Place } from '../../src/types/historyAtlas';

function makeEvent(overrides: Partial<HistoryEvent> & Pick<HistoryEvent, 'id' | 'date_start' | 'place_id'>): HistoryEvent {
  return {
    id: overrides.id,
    date_start: overrides.date_start,
    date_end: overrides.date_end ?? null,
    place_id: overrides.place_id,
    lat: overrides.lat ?? 0,
    lon: overrides.lon ?? 0,
    country: overrides.country ?? 'US',
    title_zh: overrides.title_zh ?? '事件标题',
    title_en: overrides.title_en ?? 'Event title',
    summary_zh: overrides.summary_zh ?? '这是摘要',
    category: overrides.category ?? 'politics',
    importance: overrides.importance ?? 3,
    source_url: overrides.source_url ?? 'https://en.wikipedia.org/wiki/Test',
    source_title: overrides.source_title ?? 'Test',
    source_status: overrides.source_status ?? 'seed',
  };
}

function makePlace(overrides: Partial<Place> & Pick<Place, 'id' | 'name_en'>): Place {
  return {
    id: overrides.id,
    name_zh: overrides.name_zh ?? overrides.name_en,
    name_en: overrides.name_en,
    lat: overrides.lat ?? 0,
    lon: overrides.lon ?? 0,
    key_place: overrides.key_place ?? false,
    aliases: overrides.aliases ?? [],
  };
}

const events = [
  makeEvent({ id: 'single-edge', date_start: '1776-01-01', place_id: 'philadelphia', importance: 4, title_en: 'Common Sense', title_zh: '常识出版' }),
  makeEvent({ id: 'range-spanning', date_start: '1775-04-19', date_end: '1783-09-03', place_id: 'boston', importance: 5, title_en: 'Revolutionary War', title_zh: '独立战争', country: 'BOTH' }),
  makeEvent({ id: 'later', date_start: '1776-12-26', place_id: 'trenton', importance: 5, title_en: 'Battle of Trenton', title_zh: '特伦顿战役' }),
  makeEvent({ id: 'outside-before', date_start: '1773-12-16', place_id: 'boston', importance: 4, title_en: 'Boston Tea Party', title_zh: '波士顿倾茶事件' }),
  makeEvent({ id: 'other-country', date_start: '1776-07-04', place_id: 'paris', importance: 5, title_en: 'French assistance', title_zh: '法国援助', country: 'OTHER' }),
  makeEvent({ id: 'after-edge', date_start: '1776-12-31', place_id: 'paris', importance: 1, title_en: 'Last day', title_zh: '岁末', country: 'UK' }),
];

describe('window intersection', () => {
  it('includes boundary dates and events whose range overlaps the window', () => {
    expect(eventIntersectsWindow(events[0], '1776-01-01', '1776-12-30')).toBe(true);
    expect(eventIntersectsWindow(events[1], '1776-01-01', '1776-12-30')).toBe(true);
    expect(eventIntersectsWindow(events[3], '1776-01-01', '1776-12-30')).toBe(false);
    expect(eventIntersectsWindow(events[5], '1776-01-01', '1776-12-30')).toBe(false);
    expect(selectWindowEvents(events, '1776-01-01', '1776-12-30').map((event) => event.id)).toEqual([
      'single-edge',
      'range-spanning',
      'later',
      'other-country',
    ]);
  });

  it('returns an empty array for a window with no events', () => {
    expect(selectWindowEvents(events, '1900-01-01', '1900-12-31')).toEqual([]);
  });
});

describe('current-country stream', () => {
  it('excludes OTHER and sorts by importance descending, then date ascending', () => {
    const stream = selectStreamEvents(events, '1776-01-01', '1776-12-30');
    expect(stream.map((event) => event.id)).toEqual(['range-spanning', 'later', 'single-edge']);
    expect(stream.map((event) => event.importance)).toEqual([5, 5, 4]);
    expect([...stream].sort(compareByImportance).map((event) => event.id)).toEqual(stream.map((event) => event.id));
  });

  it('filters stream events by country, category and importance', () => {
    const categorizedEvents = events.map((event) =>
      event.id === 'later' ? { ...event, category: 'war' as const } : event,
    );
    expect(filterStreamEvents(events, { ...ALL_STREAM_FILTERS, country: 'OTHER' }).map((event) => event.id)).toEqual([
      'other-country',
    ]);
    expect(
      filterStreamEvents(categorizedEvents, { ...ALL_STREAM_FILTERS, category: 'war' }).map(
        (event) => event.id,
      ),
    ).toEqual(['later']);
    expect(
      filterStreamEvents(events, { ...ALL_STREAM_FILTERS, importance: 5 }).map((event) => event.id),
    ).toEqual(['range-spanning', 'later', 'other-country']);
    expect(
      filterStreamEvents(categorizedEvents, {
        country: 'US',
        category: 'war',
        importance: 5,
      }).map((event) => event.id),
    ).toEqual(['later']);
    expect(
      filterStreamEvents(categorizedEvents, { country: 'UK', category: 'war', importance: 5 }),
    ).toEqual([]);
  });
});

describe('place year lists', () => {
  it('sorts all place events chronologically and filters them to the current window', () => {
    const all = selectPlaceEvents(events, 'boston');
    expect(all.map((event) => event.date_start)).toEqual(['1773-12-16', '1775-04-19']);
    const current = selectPlaceEvents(events, 'boston', { startDate: '1776-01-01', endDate: '1776-12-30' });
    expect(current.map((event) => event.id)).toEqual(['range-spanning']);
  });

  it('counts events by place', () => {
    const counts = getPlaceEventCounts(events);
    expect(counts.get('boston')).toBe(2);
    expect(counts.get('paris')).toBe(2);
    expect(counts.get('london')).toBeUndefined();
  });
});

describe('search', () => {
  const places = [
    makePlace({ id: 'london', name_zh: '伦敦', name_en: 'London', key_place: true, aliases: ['伦敦', 'London'] }),
    makePlace({ id: 'compiegne', name_zh: '贡比涅', name_en: 'Compiègne', aliases: ['Compiegne'] }),
    makePlace({ id: 'boston', name_zh: '波士顿', name_en: 'Boston', key_place: true }),
  ];
  const eventFixtures = [
    makeEvent({ id: 'boston-tea-party', date_start: '1773-12-16', place_id: 'boston', title_en: 'Boston Tea Party', title_zh: '波士顿倾茶事件', importance: 5 }),
    makeEvent({ id: 'boston-massacre', date_start: '1770-03-05', place_id: 'boston', title_en: 'Boston Massacre', title_zh: '波士顿惨案', importance: 4 }),
    makeEvent({ id: 'london-fire', date_start: '1666-09-02', place_id: 'london', title_en: 'Great Fire of London', title_zh: '伦敦大火', importance: 5, summary_zh: '波士顿不在摘要里' }),
  ];

  it('normalizes case, spacing and diacritics', () => {
    expect(normalizeSearchText('  Compiègne  ')).toBe('compiegne');
    expect(normalizeSearchText('BOSTON   Tea Party')).toBe('boston tea party');
  });

  it('matches place names, aliases, and event titles in both languages', () => {
    expect(searchAtlas('伦敦', eventFixtures, places).places.map((place) => place.id)).toEqual(['london']);
    expect(searchAtlas('london', eventFixtures, places).events.map((event) => event.id)).toEqual(['london-fire']);
    expect(searchAtlas('boston', eventFixtures, places).events.map((event) => event.id)).toEqual(['boston-tea-party', 'boston-massacre']);
    expect(searchAtlas('波士顿倾茶', eventFixtures, places).events.map((event) => event.id)).toEqual(['boston-tea-party']);
    expect(searchAtlas('compiegne', eventFixtures, places).places.map((place) => place.id)).toEqual(['compiegne']);
  });

  it('does not search summaries and returns empty results for blank or unmatched queries', () => {
    expect(searchAtlas('摘要', eventFixtures, places).events).toEqual([]);
    expect(searchAtlas('摘要', eventFixtures, places).places).toEqual([]);
    expect(searchAtlas('   ', eventFixtures, places)).toEqual({ places: [], events: [], totalPlaces: 0, totalEvents: 0 });
    expect(searchAtlas('not-a-real-title', eventFixtures, places)).toEqual({
      places: [],
      events: [],
      totalPlaces: 0,
      totalEvents: 0,
    });
  });

  it('caps the visible lists while reporting total matches', () => {
    const limited = searchAtlas('boston', eventFixtures, places, { places: 0, events: 1 });
    expect(limited.events).toHaveLength(1);
    expect(limited.totalEvents).toBe(2);
    expect(limited.totalPlaces).toBe(1);
  });

  it('finds concrete events through canonical topic aliases', () => {
    const topicEvents = [
      makeEvent({
        id: 'glorious-revolution',
        date_start: '1688-11-05',
        place_id: 'london',
        importance: 5,
        title_en: 'William of Orange lands at Brixham',
        title_zh: '奥兰治亲王威廉在布里克瑟姆登陆',
      }),
      makeEvent({
        id: 'bill-of-rights-1689',
        date_start: '1689-12-16',
        place_id: 'london',
        importance: 5,
        title_en: 'Bill of Rights 1689',
        title_zh: '《1689年权利法案》获御准',
      }),
      makeEvent({
        id: 'unrelated',
        date_start: '1700-01-01',
        place_id: 'london',
        title_en: 'Unrelated',
        title_zh: '无关事件',
      }),
    ];
    const zh = searchAtlas('光荣革命', topicEvents, []);
    expect(zh.events.map((event) => event.id)).toEqual(['bill-of-rights-1689', 'glorious-revolution']);
    expect(zh.totalEvents).toBe(2);
    const en = searchAtlas('Glorious Revolution', topicEvents, []);
    expect(en.events.map((event) => event.id)).toEqual(['bill-of-rights-1689', 'glorious-revolution']);
  });
});
