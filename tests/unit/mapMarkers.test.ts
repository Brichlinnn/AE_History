import { describe, expect, it } from 'vitest';
import {
  DEFAULT_KEY_PLACE_MERGE_KM,
  buildWindowMarkerModel,
  findAssociatedKeyPlace,
  haversineDistanceKm,
  isValidMapCoordinate,
  resolveEventCoordinates,
  toLngLat,
} from '../../src/lib/mapMarkers';
import type { HistoryEvent, Place } from '../../src/types/historyAtlas';

function place(
  id: string,
  lat: number,
  lon: number,
  key_place = false,
): Place {
  return { id, name_zh: id, name_en: id, lat, lon, key_place, aliases: [] };
}

function event(
  id: string,
  date_start: string,
  place_id: string,
  lat: number,
  lon: number,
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
    importance: 4,
    source_url: `https://en.wikipedia.org/wiki/${id}`,
    source_title: id,
    source_status: 'seed',
  };
}

const london = place('london', 51.5074, -0.1278, true);
const philadelphia = place('philadelphia', 39.9526, -75.1652, true);
const putney = place('putney', 51.4613, -0.218);
const nottingham = place('nottingham', 52.9548, -1.1581);
const albany = place('albany', 42.6526, -73.7562);
const places = [london, philadelphia, putney, nottingham, albany];

describe('coordinate validation and fallback', () => {
  it('accepts only finite, in-range WGS84 coordinates', () => {
    expect(isValidMapCoordinate(51.5074, -0.1278)).toBe(true);
    expect(isValidMapCoordinate(0, 0)).toBe(true);
    expect(isValidMapCoordinate(91, 0)).toBe(false);
    expect(isValidMapCoordinate(0, -181)).toBe(false);
    expect(isValidMapCoordinate(Number.NaN, 0)).toBe(false);
    expect(isValidMapCoordinate(undefined, 0)).toBe(false);
    expect(isValidMapCoordinate('51', 0)).toBe(false);
    expect(toLngLat(51.5, -0.1)).toEqual({ lng: -0.1, lat: 51.5 });
    expect(toLngLat(999, -0.1)).toBeNull();
  });

  it('uses valid event coordinates first and falls back to the place for missing or invalid event coordinates', () => {
    const placeById = new Map(places.map((item) => [item.id, item]));
    const own = resolveEventCoordinates(event('own', '1700-01-01', 'london', 10, 20), placeById);
    expect(own).toEqual({ lng: 20, lat: 10, source: 'event' });

    for (const bad of [
      { lat: Number.NaN, lon: -0.1 },
      { lat: 95, lon: -0.1 },
      { lat: 51.5, lon: 181 },
      { lat: undefined as unknown as number, lon: undefined as unknown as number },
    ]) {
      const fallback = resolveEventCoordinates(
        event('bad', '1700-01-01', 'london', bad.lat, bad.lon),
        placeById,
      );
      expect(fallback).toEqual({ lng: london.lon, lat: london.lat, source: 'place' });
    }
  });

  it('returns null when event and place coordinates are both invalid or the place is missing', () => {
    const badPlace = place('broken', Number.NaN, -0.1);
    const placeById = new Map([...places, badPlace].map((item) => [item.id, item]));
    expect(resolveEventCoordinates(event('bad-both', '1700-01-01', 'broken', 200, 0), placeById)).toBeNull();
    expect(resolveEventCoordinates(event('missing', '1700-01-01', 'nowhere', Number.NaN, 0), placeById)).toBeNull();
  });
});

describe('key-place association and 15km threshold', () => {
  it('associates a nearby non-key place with its key place with an inclusive configurable radius', () => {
    expect(DEFAULT_KEY_PLACE_MERGE_KM).toBe(15);
    const distanceKm = haversineDistanceKm(putney.lat, putney.lon, london.lat, london.lon);
    expect(distanceKm).toBeGreaterThan(0);
    expect(distanceKm).toBeLessThan(DEFAULT_KEY_PLACE_MERGE_KM);
    expect(distanceKm).toBeGreaterThan(5);
    const coordinates = { lng: putney.lon, lat: putney.lat };
    expect(findAssociatedKeyPlace({ place_id: 'putney' }, coordinates, [london, philadelphia])).toBe(london);
    expect(findAssociatedKeyPlace({ place_id: 'putney' }, coordinates, [london], distanceKm)).toBe(london);
    expect(findAssociatedKeyPlace({ place_id: 'putney' }, coordinates, [london], distanceKm - 0.01)).toBeNull();
    expect(findAssociatedKeyPlace({ place_id: 'putney' }, coordinates, [london, nottingham], 10)).toBe(london);
  });

  it('prioritises the event place_id when it already is a key place, even with distant coordinates', () => {
    const farEvent = event('far', '1700-01-01', 'london', 40.7128, -74.006);
    expect(findAssociatedKeyPlace(farEvent, { lat: 40.7128, lng: -74.006 }, [london, philadelphia])).toBe(london);
  });

  it('does not merge a non-key event far from every key place', () => {
    expect(haversineDistanceKm(nottingham.lat, nottingham.lon, london.lat, london.lon)).toBeGreaterThan(100);
    expect(
      findAssociatedKeyPlace({ place_id: 'nottingham' }, { lng: nottingham.lon, lat: nottingham.lat }, [london, philadelphia]),
    ).toBeNull();
    expect(haversineDistanceKm(Number.NaN, 0, london.lat, london.lon)).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('merged window marker model', () => {
  it('keeps one key-place primary for key and nearby non-key events and never creates their event dots', () => {
    const keyA = event('five-members', '1642-01-04', 'london', 51.5074, -0.1278);
    const keyB = event('king-returns', '1660-05-29', 'london', 51.5074, -0.1278);
    const nearby = event('putney-debate', '1647-10-28', 'putney', 51.4613, -0.218);
    const crosstown = event('philadelphia-event', '1776-07-04', 'philadelphia', 39.9526, -75.1652);
    const model = buildWindowMarkerModel([keyA, keyB, nearby, crosstown], places);

    expect(model.eventMarkers).toEqual([]);
    expect(model.keyPlaceEventCounts).toEqual({ london: 3, philadelphia: 1 });
    expect(model.keyPlaceEventIds.london.sort()).toEqual(['five-members', 'king-returns', 'putney-debate']);
    for (const id of ['five-members', 'king-returns', 'putney-debate']) {
      expect(model.eventTargets[id]).toMatchObject({
        kind: 'key-place',
        markerId: 'key-place:london',
        placeId: 'london',
        lngLat: { lng: -0.1278, lat: 51.5074 },
      });
      expect(model.eventTargets[id]).toBe(model.eventTargets['five-members']);
    }
    expect(model.eventTargets['philadelphia-event']?.markerId).toBe('key-place:philadelphia');
    expect(model.skippedEventIds).toEqual([]);
  });

  it('keeps standalone non-key events at their true coordinates, including invalid-coordinate place fallback', () => {
    const normal = event('first-english-civil-war', '1642-08-22', 'nottingham', 52.9548, -1.1581);
    const fallback = event('nottingham-fallback', '1643-01-01', 'nottingham', Number.NaN, Number.NaN);
    const badPlace = place('bad-place', Number.NaN, Number.NaN);
    const broken = event('broken-both', '1643-01-02', 'bad-place', Number.NaN, 500);
    const model = buildWindowMarkerModel([normal, fallback, broken], [...places, badPlace]);

    expect(model.eventMarkers).toHaveLength(2);
    expect(model.eventMarkers.map((target) => target.markerId).sort()).toEqual([
      'event:first-english-civil-war',
      'event:nottingham-fallback',
    ]);
    expect(model.eventTargets['first-english-civil-war']).toMatchObject({
      kind: 'event',
      markerId: 'event:first-english-civil-war',
      lngLat: { lng: -1.1581, lat: 52.9548 },
    });
    expect(model.eventTargets['nottingham-fallback']).toMatchObject({
      kind: 'event',
      lngLat: { lng: nottingham.lon, lat: nottingham.lat },
    });
    expect(model.skippedEventIds).toEqual(['broken-both']);
    expect(model.eventTargets['broken-both']).toBeUndefined();
    expect(model.eventMarkers.some((target) => target.eventIds.includes('broken-both'))).toBe(false);
    expect(model.keyPlaceEventCounts.nottingham).toBeUndefined();
  });

  it('aggregates multiple same-day events at one non-key place into one primary marker', () => {
    const a = event('albany-a', '1754-06-19', 'albany', albany.lat, albany.lon);
    const b = event('albany-b', '1754-06-19', 'albany', albany.lat, albany.lon);
    const nextDay = event('albany-c', '1754-06-20', 'albany', albany.lat, albany.lon);
    const model = buildWindowMarkerModel([a, b, nextDay], places);

    expect(model.eventMarkers).toHaveLength(2);
    const cluster = model.eventTargets['albany-a'];
    expect(cluster).toMatchObject({
      kind: 'event-cluster',
      markerId: 'event-cluster:albany:1754-06-19',
      placeId: 'albany',
      date: '1754-06-19',
      lngLat: { lng: albany.lon, lat: albany.lat },
    });
    expect(cluster.eventIds).toEqual(['albany-a', 'albany-b']); // both kept, none dropped
    expect(model.eventTargets['albany-b']).toBe(cluster);
    expect(model.eventTargets['albany-c']?.markerId).toBe('event:albany-c');
    expect(model.eventMarkers.filter((target) => target.kind === 'event-cluster')).toHaveLength(1);
    expect(model.keyPlaceEventCounts).toEqual({});
  });

  it('emits no marker at all for an event with no valid event or place coordinates', () => {
    const badPlace = place('bad-place', 95, 300);
    const model = buildWindowMarkerModel(
      [event('impossible', '1700-01-01', 'bad-place', Number.NaN, 0)],
      [...places, badPlace],
    );
    expect(model.eventMarkers).toEqual([]);
    expect(model.eventTargets).toEqual({});
    expect(model.keyPlaceEventCounts).toEqual({});
    expect(model.skippedEventIds).toEqual(['impossible']);
    for (const target of model.eventMarkers) {
      expect(Number.isFinite(target.lngLat.lat)).toBe(true);
      expect(Number.isFinite(target.lngLat.lng)).toBe(true);
    }
  });

  it('reports invalid key-place coordinates and never selects them as association targets', () => {
    const brokenKey = place('broken-key', Number.NaN, -0.1, true);
    const model = buildWindowMarkerModel(
      [event('london-event', '1700-01-01', 'london', 51.5074, -0.1278)],
      [...places, brokenKey],
    );
    expect(model.invalidKeyPlaceIds).toEqual(['broken-key']);
    expect(model.eventTargets['london-event']?.markerId).toBe('key-place:london');
  });

  it('keeps an event as a standalone marker when its key place is hidden by the year filter', () => {
    const londonEvent = event('london-hidden-year', '1700-01-01', 'london', 51.5074, -0.1278);
    const model = buildWindowMarkerModel([londonEvent], places, {
      activeKeyPlaceIds: new Set(['philadelphia']),
    });
    expect(model.eventTargets['london-hidden-year']).toMatchObject({
      kind: 'event',
      markerId: 'event:london-hidden-year',
      placeId: 'london',
    });
    expect(model.keyPlaceEventCounts.london).toBeUndefined();
    expect(model.eventMarkers).toHaveLength(1);
  });
});
