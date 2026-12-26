import type { HistoryEvent, Place } from '../types/historyAtlas';

/** Events at a non-key place within this distance of a key place snap to it. */
export const DEFAULT_KEY_PLACE_MERGE_KM = 15;

export interface LngLat {
  lng: number;
  lat: number;
}

export function isValidMapCoordinate(lat: unknown, lon: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

export function toLngLat(lat: unknown, lon: unknown): LngLat | null {
  return isValidMapCoordinate(lat, lon) ? { lng: lon as number, lat: lat as number } : null;
}

/** Great-circle distance; invalid inputs return Infinity so they never match. */
export function haversineDistanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  if (!isValidMapCoordinate(aLat, aLon) || !isValidMapCoordinate(bLat, bLon)) return Number.POSITIVE_INFINITY;
  const earthRadiusKm = 6371.0088;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(bLat - aLat);
  const dLon = toRadians(bLon - aLon);
  const lat1 = toRadians(aLat);
  const lat2 = toRadians(bLat);
  const haversine =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(haversine)));
}

export interface ResolvedEventCoordinates extends LngLat {
  source: 'event' | 'place';
}

/**
 * Coordinates are only ever real WGS84 candidates: the event's own valid
 * lat/lon first, then the referenced place. There is deliberately no (0,0) or
 * container-relative fallback; an unresolvable event returns null and is skipped.
 */
export function resolveEventCoordinates(
  event: HistoryEvent,
  placeById: ReadonlyMap<string, Place>,
): ResolvedEventCoordinates | null {
  if (isValidMapCoordinate(event.lat, event.lon)) {
    return { lng: event.lon, lat: event.lat, source: 'event' };
  }
  const place = placeById.get(event.place_id);
  if (place && isValidMapCoordinate(place.lat, place.lon)) {
    return { lng: place.lon, lat: place.lat, source: 'place' };
  }
  return null;
}

/**
 * Merge priority: the event's own place_id when it is a key place; otherwise
 * the nearest key place within the configurable radius (inclusive).
 */
export function findAssociatedKeyPlace(
  event: Pick<HistoryEvent, 'place_id'>,
  coordinates: LngLat,
  keyPlaces: readonly Place[],
  thresholdKm = DEFAULT_KEY_PLACE_MERGE_KM,
): Place | null {
  const direct = keyPlaces.find((place) => place.id === event.place_id && place.key_place === true);
  if (direct) return direct;
  const radius = Number.isFinite(thresholdKm) && thresholdKm >= 0 ? thresholdKm : DEFAULT_KEY_PLACE_MERGE_KM;
  let nearest: Place | null = null;
  let nearestKm = Number.POSITIVE_INFINITY;
  for (const place of keyPlaces) {
    if (place.key_place !== true || !isValidMapCoordinate(place.lat, place.lon)) continue;
    const distanceKm = haversineDistanceKm(coordinates.lat, coordinates.lng, place.lat, place.lon);
    if (distanceKm <= radius && distanceKm < nearestKm) {
      nearest = place;
      nearestKm = distanceKm;
    }
  }
  return nearest;
}

export type EventMarkerKind = 'key-place' | 'event' | 'event-cluster';

export interface EventMarkerTarget {
  markerId: string;
  kind: EventMarkerKind;
  /** Key place id for snapped merges, otherwise the event's original place id. */
  placeId: string;
  lngLat: LngLat;
  eventIds: string[];
  date?: string;
}

export interface WindowMarkerModel {
  keyPlaceEventCounts: Record<string, number>;
  keyPlaceEventIds: Record<string, string[]>;
  eventMarkers: EventMarkerTarget[];
  eventTargets: Record<string, EventMarkerTarget>;
  skippedEventIds: string[];
  invalidKeyPlaceIds: string[];
}

export interface MarkerModelOptions {
  keyPlaceMergeThresholdKm?: number;
  /** Key places whose markers are active for the current map year. */
  activeKeyPlaceIds?: ReadonlySet<string>;
}

/**
 * Builds the only map-marker model used by both DOM markers and pulse targets.
 *
 * - Every event with a valid key-place association is represented by that key
 *   place's permanent marker only (no separate event dot), including events
 *   whose own place_id is non-key but whose coordinates fall within the radius.
 * - Non-key individual events keep standalone event markers.
 * - Multiple non-key events at the same place on the same natural day become
 *   one aggregate primary marker; other dates remain independent markers.
 * - Invalid coordinates are collected in skippedEventIds for warning logging;
 *   they never become container-(0,0) markers.
 */
export function buildWindowMarkerModel(
  windowEvents: readonly HistoryEvent[],
  places: readonly Place[],
  options: MarkerModelOptions = {},
): WindowMarkerModel {
  const placeById = new Map(places.map((place) => [place.id, place]));
  const thresholdKm = options.keyPlaceMergeThresholdKm ?? DEFAULT_KEY_PLACE_MERGE_KM;
  const keyPlaces = places.filter(
    (place) =>
      place.key_place === true &&
      (options.activeKeyPlaceIds === undefined || options.activeKeyPlaceIds.has(place.id)),
  );
  const invalidKeyPlaceIds = keyPlaces
    .filter((place) => !isValidMapCoordinate(place.lat, place.lon))
    .map((place) => place.id);
  const validKeyPlaces = keyPlaces.filter((place) => isValidMapCoordinate(place.lat, place.lon));

  const model: WindowMarkerModel = {
    keyPlaceEventCounts: {},
    keyPlaceEventIds: {},
    eventMarkers: [],
    eventTargets: {},
    skippedEventIds: [],
    invalidKeyPlaceIds,
  };
  const keyTargets = new Map<string, EventMarkerTarget>();
  const nonKeyBuckets = new Map<string, Array<{ event: HistoryEvent; coordinates: LngLat }>>();

  for (const event of windowEvents) {
    const resolved = resolveEventCoordinates(event, placeById);
    if (!resolved) {
      model.skippedEventIds.push(event.id);
      continue;
    }
    const keyPlace = findAssociatedKeyPlace(event, resolved, validKeyPlaces, thresholdKm);
    if (keyPlace) {
      let target = keyTargets.get(keyPlace.id);
      if (!target) {
        target = {
          markerId: `key-place:${keyPlace.id}`,
          kind: 'key-place',
          placeId: keyPlace.id,
          lngLat: { lng: keyPlace.lon, lat: keyPlace.lat },
          eventIds: [],
        };
        keyTargets.set(keyPlace.id, target);
      }
      target.eventIds.push(event.id);
      model.eventTargets[event.id] = target;
      continue;
    }
    const bucketKey = `${event.place_id}\u0000${event.date_start}`;
    const bucket = nonKeyBuckets.get(bucketKey);
    if (bucket) bucket.push({ event, coordinates: resolved });
    else nonKeyBuckets.set(bucketKey, [{ event, coordinates: resolved }]);
  }

  for (const bucket of nonKeyBuckets.values()) {
    const first = bucket[0];
    let target: EventMarkerTarget;
    if (bucket.length === 1) {
      target = {
        markerId: `event:${first.event.id}`,
        kind: 'event',
        placeId: first.event.place_id,
        lngLat: { lng: first.coordinates.lng, lat: first.coordinates.lat },
        eventIds: [first.event.id],
      };
    } else {
      const place = placeById.get(first.event.place_id);
      const placeLngLat = place ? toLngLat(place.lat, place.lon) : null;
      target = {
        markerId: `event-cluster:${first.event.place_id}:${first.event.date_start}`,
        kind: 'event-cluster',
        placeId: first.event.place_id,
        lngLat: placeLngLat ?? { lng: first.coordinates.lng, lat: first.coordinates.lat },
        eventIds: bucket.map((item) => item.event.id),
        date: first.event.date_start,
      };
    }
    model.eventMarkers.push(target);
    for (const eventId of target.eventIds) model.eventTargets[eventId] = target;
  }
  model.eventMarkers.sort((a, b) => a.markerId.localeCompare(b.markerId));

  for (const target of keyTargets.values()) {
    model.keyPlaceEventCounts[target.placeId] = target.eventIds.length;
    model.keyPlaceEventIds[target.placeId] = [...target.eventIds];
  }
  return model;
}
