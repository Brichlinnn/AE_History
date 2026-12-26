import type { CountryCode, EventCategory, HistoryEvent, Place } from '../types/historyAtlas';
import { TOPIC_ALIASES } from './topicAliases';

export function eventIntersectsWindow(event: HistoryEvent, windowStart: string, windowEnd: string): boolean {
  const eventEnd = event.date_end ?? event.date_start;
  return event.date_start <= windowEnd && eventEnd >= windowStart;
}

export function selectWindowEvents(events: HistoryEvent[], windowStart: string, windowEnd: string): HistoryEvent[] {
  return events.filter((event) => eventIntersectsWindow(event, windowStart, windowEnd));
}

export function compareByImportance(a: HistoryEvent, b: HistoryEvent): number {
  if (a.importance !== b.importance) return b.importance - a.importance;
  if (a.date_start !== b.date_start) return a.date_start < b.date_start ? -1 : 1;
  return a.title_en.localeCompare(b.title_en);
}

export function sortChronologically(a: HistoryEvent, b: HistoryEvent): number {
  if (a.date_start !== b.date_start) return a.date_start < b.date_start ? -1 : 1;
  if (a.importance !== b.importance) return b.importance - a.importance;
  return a.id.localeCompare(b.id);
}

/** Current-window stream: UK + US + BOTH, highest importance first. */
export function selectStreamEvents(events: HistoryEvent[], windowStart: string, windowEnd: string): HistoryEvent[] {
  return selectWindowEvents(events, windowStart, windowEnd)
    .filter((event) => event.country !== 'OTHER')
    .sort(compareByImportance);
}

export interface StreamFilters {
  country: 'ALL' | CountryCode;
  category: 'ALL' | EventCategory;
  importance: 'ALL' | HistoryEvent['importance'];
}

export const ALL_STREAM_FILTERS: StreamFilters = {
  country: 'ALL',
  category: 'ALL',
  importance: 'ALL',
};

export function filterStreamEvents(events: HistoryEvent[], filters: StreamFilters): HistoryEvent[] {
  return events.filter(
    (event) =>
      (filters.country === 'ALL' || event.country === filters.country) &&
      (filters.category === 'ALL' || event.category === filters.category) &&
      (filters.importance === 'ALL' || event.importance === filters.importance),
  );
}

export function selectPlaceEvents(
  events: HistoryEvent[],
  placeId: string,
  windowRange?: { startDate: string; endDate: string },
): HistoryEvent[] {
  return events
    .filter((event) => event.place_id === placeId)
    .filter((event) =>
      windowRange ? eventIntersectsWindow(event, windowRange.startDate, windowRange.endDate) : true,
    )
    .sort(sortChronologically);
}

export function getPlaceEventCounts(events: HistoryEvent[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const event of events) counts.set(event.place_id, (counts.get(event.place_id) ?? 0) + 1);
  return counts;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('en-US')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchScore(candidates: string[], query: string): number | null {
  let best: number | null = null;
  for (const candidate of candidates) {
    const normalized = normalizeSearchText(candidate);
    if (!normalized) continue;
    let score: number | null = null;
    if (normalized === query) score = 0;
    else if (normalized.startsWith(query)) score = 1;
    else if (normalized.includes(query)) score = 2;
    if (score !== null && (best === null || score < best)) best = score;
  }
  return best;
}

export interface SearchResults {
  places: Place[];
  events: HistoryEvent[];
  totalPlaces: number;
  totalEvents: number;
}

/** Searches place names/aliases and event titles only, never summaries. */
export function searchAtlas(
  rawQuery: string,
  events: HistoryEvent[],
  places: Place[],
  limits: { places?: number; events?: number } = {},
): SearchResults {
  const query = normalizeSearchText(rawQuery);
  if (!query) return { places: [], events: [], totalPlaces: 0, totalEvents: 0 };
  const placeLimit = limits.places ?? 6;
  const eventLimit = limits.events ?? 8;

  const topicEventIds = new Set<string>();
  for (const alias of TOPIC_ALIASES) {
    const matched = alias.phrases.some((phrase) => {
      const normalized = normalizeSearchText(phrase);
      return normalized === query || normalized.startsWith(query);
    });
    if (matched) for (const eventId of alias.eventIds) topicEventIds.add(eventId);
  }

  const matchedPlaces = places
    .map((place) => ({
      place,
      score: matchScore([place.name_zh, place.name_en, ...place.aliases], query),
    }))
    .filter((entry): entry is { place: Place; score: number } => entry.score !== null)
    .sort((a, b) => {
      if (a.place.key_place !== b.place.key_place) return a.place.key_place ? -1 : 1;
      if (a.score !== b.score) return a.score - b.score;
      return a.place.name_en.localeCompare(b.place.name_en);
    });

  const matchedEvents = events
    .map((event) => ({
      event,
      score:
        matchScore([event.title_zh, event.title_en], query) ?? (topicEventIds.has(event.id) ? 0 : null),
    }))
    .filter((entry): entry is { event: HistoryEvent; score: number } => entry.score !== null)
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      if (a.event.importance !== b.event.importance) return b.event.importance - a.event.importance;
      if (a.event.date_start !== b.event.date_start) return a.event.date_start < b.event.date_start ? 1 : -1;
      return a.event.title_en.localeCompare(b.event.title_en);
    });

  return {
    places: matchedPlaces.slice(0, placeLimit).map((entry) => entry.place),
    events: matchedEvents.slice(0, eventLimit).map((entry) => entry.event),
    totalPlaces: matchedPlaces.length,
    totalEvents: matchedEvents.length,
  };
}
