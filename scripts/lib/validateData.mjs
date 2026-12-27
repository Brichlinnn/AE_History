import { findDuplicateEventPairs, validateRegionalAffiliations } from './eventQuality.mjs';
import { POLITY_TYPE_ZH, validateTerritoryOverview } from './territoryContent.mjs';

export const EVENT_CATEGORIES = [
  'politics',
  'war',
  'treaty',
  'economy',
  'society',
  'science',
  'culture',
  'disaster',
  'rights',
  'exploration',
];
export const COUNTRY_CODES = ['UK', 'US', 'BOTH', 'OTHER'];
export const SOURCE_STATUSES = ['verified', 'seed'];
export const DATE_PRECISIONS = ['day', 'month', 'year', 'era'];
export const MIN_DATE = '1600-01-01';
export const MAX_DATE = '2025-12-31';
export const REQUIRED_KEY_PLACE_IDS = [
  'london',
  'edinburgh',
  'manchester',
  'liverpool',
  'bristol',
  'boston',
  'new-york',
  'philadelphia',
  'washington-dc',
  'chicago',
  'los-angeles',
  'san-francisco',
];
export const PRESET_YEARS = [1600, 1707, 1776, 1801, 1815, 1861, 1865, 1914, 1939, 1945, 1963, 2001, 2025];

export function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isLastDayOfMonth(value) {
  if (!isValidDateString(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate() === day;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function countBy(items, getKey) {
  const counts = {};
  for (const item of items) {
    const key = getKey(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/**
 * Pure structural and editorial validation. It never mutates its input and
 * makes no network requests, so it can be reused by Vitest and CLI checks.
 */
export function validateAtlasData(bundle) {
  const { events, places, keyPlaces, countries, territories } = bundle;
  const errors = [];
  const addError = (message) => errors.push(message);

  if (!Array.isArray(events)) {
    addError('events.json must be an array');
    return { ok: false, errors, stats: null };
  }
  if (!Array.isArray(places)) addError('places.json must be an array');
  if (!Array.isArray(keyPlaces)) addError('key_places.json must be an array');

  const placesSafe = Array.isArray(places) ? places : [];
  const keyPlacesSafe = Array.isArray(keyPlaces) ? keyPlaces : [];
  const placeById = new Map();
  const placeIds = new Set();
  for (const place of placesSafe) {
    if (!place || typeof place !== 'object') {
      addError('places.json contains a non-object entry');
      continue;
    }
    for (const field of ['id', 'name_zh', 'name_en']) {
      if (!isNonEmptyString(place[field])) addError(`Place ${String(place.id)} has an invalid ${field}`);
    }
    if (placeIds.has(place.id)) addError(`Duplicate place id: ${String(place.id)}`);
    placeIds.add(place.id);
    placeById.set(place.id, place);
    if (!Number.isFinite(place.lat) || place.lat < -90 || place.lat > 90) addError(`Place ${String(place.id)} has invalid lat`);
    if (!Number.isFinite(place.lon) || place.lon < -180 || place.lon > 180) addError(`Place ${String(place.id)} has invalid lon`);
    if (typeof place.key_place !== 'boolean') addError(`Place ${String(place.id)} key_place must be boolean`);
    if (!Array.isArray(place.aliases) || place.aliases.some((alias) => typeof alias !== 'string')) {
      addError(`Place ${String(place.id)} aliases must be a string array`);
    }
    // Optional era metadata is backward compatible: legacy places without
    // these fields remain valid and simply stay visible on every map year.
    if (
      place.founded_year !== undefined &&
      place.founded_year !== null &&
      (!Number.isInteger(place.founded_year) || place.founded_year < -4000 || place.founded_year > 2025)
    ) {
      addError(`Place ${String(place.id)} has invalid founded_year`);
    }
    for (const field of ['active_from', 'active_to']) {
      const value = place[field];
      if (value !== undefined && value !== null && !isValidDateString(value)) {
        addError(`Place ${String(place.id)} has invalid ${field}`);
      }
    }
    if (place.active_from && place.active_to && place.active_to < place.active_from) {
      addError(`Place ${String(place.id)} active_to precedes active_from`);
    }
    if (place.historical_names !== undefined) {
      if (!Array.isArray(place.historical_names)) {
        addError(`Place ${String(place.id)} historical_names must be an array`);
      } else {
        for (const [index, entry] of place.historical_names.entries()) {
          if (
            !entry ||
            typeof entry !== 'object' ||
            !isNonEmptyString(entry.name_zh) ||
            !isNonEmptyString(entry.name_en) ||
            !Number.isInteger(entry.from_year) ||
            (entry.to_year !== null && !Number.isInteger(entry.to_year)) ||
            (entry.to_year !== null && entry.to_year < entry.from_year)
          ) {
            addError(`Place ${String(place.id)} historical_names[${index}] is invalid`);
          }
        }
      }
    }
  }

  const eventIds = new Set();
  const allEventIds = new Set(
    events.filter((event) => isNonEmptyString(event?.id)).map((event) => event.id),
  );
  const keyPlaceEventCounts = {};
  const eventYears = [];
  let hasValidDateRange = true;
  for (const [index, event] of events.entries()) {
    const label = isNonEmptyString(event?.id) ? event.id : `events[${index}]`;
    if (!event || typeof event !== 'object') {
      addError(`${label} is not an object`);
      continue;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.id ?? '')) addError(`${label} has an invalid slug id`);
    if (eventIds.has(event.id)) addError(`Duplicate event id: ${String(event.id)}`);
    eventIds.add(event.id);
    if (!isValidDateString(event.date_start)) {
      addError(`${label} has invalid date_start ${String(event.date_start)}`);
      hasValidDateRange = false;
    } else if (event.date_start < MIN_DATE || event.date_start > MAX_DATE) {
      addError(`${label} date_start is outside ${MIN_DATE}..${MAX_DATE}`);
      hasValidDateRange = false;
    }
    if (event.date_end !== null) {
      if (!isValidDateString(event.date_end)) {
        addError(`${label} has invalid date_end ${String(event.date_end)}`);
        hasValidDateRange = false;
      } else {
        if (event.date_end < event.date_start) addError(`${label} date_end precedes date_start`);
        if (event.date_end > MAX_DATE) addError(`${label} date_end is after ${MAX_DATE}`);
      }
    }
    const place = placeById.get(event.place_id);
    if (!place) addError(`${label} references unknown place_id ${String(event.place_id)}`);
    if (!COUNTRY_CODES.includes(event.country)) addError(`${label} has invalid country ${String(event.country)}`);
    for (const field of ['title_zh', 'title_en', 'summary_zh', 'source_title']) {
      if (!isNonEmptyString(event[field])) addError(`${label} has an empty ${field}`);
    }
    if (!EVENT_CATEGORIES.includes(event.category)) addError(`${label} has invalid category ${String(event.category)}`);
    if (!Number.isInteger(event.importance) || event.importance < 1 || event.importance > 5) {
      addError(`${label} importance must be an integer from 1 to 5`);
    }
    if (!SOURCE_STATUSES.includes(event.source_status)) {
      addError(`${label} has invalid source_status ${String(event.source_status)}`);
    }
    if (typeof event.source_url !== 'string') {
      addError(`${label} is missing source_url`);
    } else {
      try {
        const url = new URL(event.source_url);
        if (url.protocol !== 'https:' || url.hostname !== 'en.wikipedia.org' || !url.pathname.startsWith('/wiki/')) {
          addError(`${label} source_url must be a public English Wikipedia article URL`);
        }
      } catch {
        addError(`${label} source_url is not a valid URL`);
      }
    }
    const datePrecision = event.date_precision ?? 'day';
    if (!DATE_PRECISIONS.includes(datePrecision)) {
      addError(`${label} has invalid date_precision ${String(event.date_precision)}`);
    } else if (
      isValidDateString(event.date_start) &&
      event.date_start >= MIN_DATE &&
      event.date_start <= MAX_DATE &&
      (event.date_end === null ||
        (isValidDateString(event.date_end) &&
          event.date_end >= event.date_start &&
          event.date_end <= MAX_DATE))
    ) {
      if (datePrecision === 'month') {
        if (!event.date_start.endsWith('-01')) addError(`${label} month precision must start on day 01`);
        if (event.date_end === null) addError(`${label} month precision requires date_end`);
        else if (!isLastDayOfMonth(event.date_end)) addError(`${label} month precision must end on the last day of a month`);
      } else if (datePrecision === 'year') {
        if (!event.date_start.endsWith('-01-01')) addError(`${label} year precision must start on January 1`);
        if (event.date_end === null) addError(`${label} year precision requires date_end`);
        else if (!event.date_end.endsWith('-12-31')) addError(`${label} year precision must end on December 31`);
      } else if (datePrecision === 'era' && event.date_end === null) {
        addError(`${label} era precision requires date_end`);
      }
    }
    for (const field of ['subcategory', 'context_zh', 'significance_zh', 'source_publisher']) {
      const value = event[field];
      if (value !== undefined && value !== null && !isNonEmptyString(value)) {
        addError(`${label} has invalid ${field}`);
      }
    }
    for (const field of ['key_people', 'tags', 'related_event_ids']) {
      const value = event[field];
      if (value === undefined) continue;
      if (!Array.isArray(value) || value.some((item) => !isNonEmptyString(item))) {
        addError(`${label} ${field} must be an array of non-empty strings`);
        continue;
      }
      if (new Set(value).size !== value.length) addError(`${label} ${field} contains duplicates`);
      if (field === 'related_event_ids') {
        for (const relatedId of value) {
          if (relatedId === event.id) addError(`${label} cannot reference itself in related_event_ids`);
          else if (!allEventIds.has(relatedId)) addError(`${label} related_event_ids references unknown event ${relatedId}`);
        }
      }
    }
    if (event.verified_at !== undefined && event.verified_at !== null && !isValidDateString(event.verified_at)) {
      addError(`${label} has invalid verified_at ${String(event.verified_at)}`);
    }
    if (event.source_status === 'verified') {
      if (!isNonEmptyString(event.verified_at)) addError(`${label} verified event requires verified_at`);
      if (!isNonEmptyString(event.source_publisher)) addError(`${label} verified event requires source_publisher`);
      else if (event.source_publisher.toLowerCase() === 'wikipedia') {
        addError(`${label} verified event cannot rely on Wikipedia alone`);
      }
    } else if (event.source_status === 'seed' && event.verified_at) {
      addError(`${label} seed event must not carry verified_at`);
    }
    if (typeof event.lat !== 'number' || event.lat < -90 || event.lat > 90) addError(`${label} has invalid lat`);
    if (typeof event.lon !== 'number' || event.lon < -180 || event.lon > 180) addError(`${label} has invalid lon`);
    if (place && (Math.abs(place.lat - event.lat) > 1e-7 || Math.abs(place.lon - event.lon) > 1e-7)) {
      addError(`${label} coordinates do not match place ${event.place_id}`);
    }
    if (hasValidDateRange && isValidDateString(event.date_start)) eventYears.push(event.date_start.slice(0, 4));
    if (keyPlacesSafe.some((entry) => entry?.id === event.place_id)) {
      keyPlaceEventCounts[event.place_id] = (keyPlaceEventCounts[event.place_id] ?? 0) + 1;
    }
  }

  const regionalQuality = validateRegionalAffiliations(events);
  for (const message of regionalQuality.errors) addError(message);
  const duplicateEventCandidates = findDuplicateEventPairs(events);
  for (const pair of duplicateEventCandidates) {
    addError(`Duplicate event candidates ${pair.ids.join(' / ')}: ${pair.reasons.join('; ')}`);
  }

  if (events.length < 200) addError(`At least 200 events are required; found ${events.length}`);
  const countryCounts = countBy(events, (event) => event.country);
  const categoryCounts = countBy(events, (event) => event.category);
  const sourceStatusCounts = countBy(events, (event) => event.source_status);
  if ((countryCounts.UK ?? 0) < 80) addError(`At least 80 pure UK events are required; found ${countryCounts.UK ?? 0}`);
  if ((countryCounts.US ?? 0) < 80) addError(`At least 80 pure US events are required; found ${countryCounts.US ?? 0}`);
  for (const category of EVENT_CATEGORIES) {
    if (!categoryCounts[category]) addError(`No events in category ${category}`);
  }

  const sortedStarts = events.map((event) => event?.date_start).filter(isValidDateString).sort();
  const earliest = sortedStarts[0] ?? null;
  const latest = sortedStarts.at(-1) ?? null;
  if (!earliest || earliest.slice(0, 4) !== '1600') addError('The dataset must include a dated event in 1600');
  if (!latest || latest.slice(0, 4) !== '2025') addError('The dataset must include an event in 2025');
  const centuriesCovered = new Set(sortedStarts.map((date) => date.slice(0, 3)));
  for (const century of ['160', '170', '180', '190', '200']) {
    if (!centuriesCovered.has(century)) addError(`No events in the ${century}0s`);
  }
  for (const year of PRESET_YEARS) {
    if (!eventYears.includes(String(year))) addError(`No events for preset year ${year}`);
  }

  const keyIds = new Set();
  for (const entry of keyPlacesSafe) {
    if (!entry || !isNonEmptyString(entry.id)) {
      addError('key_places.json entry without id');
      continue;
    }
    if (keyIds.has(entry.id)) addError(`Duplicate key place id: ${entry.id}`);
    keyIds.add(entry.id);
    const place = placeById.get(entry.id);
    if (!place) addError(`Key place ${entry.id} is missing from places.json`);
    else if (place.key_place !== true) addError(`Key place ${entry.id} must have key_place=true in places.json`);
    for (const field of ['active_from', 'active_to']) {
      if (entry[field] !== null && !isValidDateString(entry[field])) {
        addError(`Key place ${entry.id} has invalid ${field}`);
      }
    }
    if (entry.active_from && entry.active_to && entry.active_to < entry.active_from) {
      addError(`Key place ${entry.id} active_to precedes active_from`);
    }
  }
  for (const place of placesSafe) {
    if (place.key_place === true && !keyIds.has(place.id)) {
      addError(`Place ${place.id} is marked key_place=true but absent from key_places.json`);
    }
  }
  for (const requiredId of REQUIRED_KEY_PLACE_IDS) {
    if (!keyIds.has(requiredId)) addError(`Required key place missing: ${requiredId}`);
  }
  if (keyIds.size < 12) addError('At least 12 key places are required');
  for (const id of keyIds) {
    const count = keyPlaceEventCounts[id] ?? 0;
    if (count < 5) addError(`Key place ${id} must have at least 5 events; found ${count}`);
  }

  if (!countries || countries.type !== 'FeatureCollection' || !Array.isArray(countries.features)) {
    addError('countries.geojson must be a FeatureCollection');
  } else {
    if (countries.features.length < 150) addError('countries.geojson has fewer features than a full Natural Earth 110m set');
    const admins = new Set(countries.features.map((feature) => feature?.properties?.ADM0_A3));
    for (const required of ['GBR', 'USA']) {
      if (!admins.has(required)) addError(`countries.geojson is missing ${required}`);
    }
  }
  let territoryFeatures = 0;
  let territorySeedCount = 0;
  let territoryVertexCount = 0;
  let territoryOverviewCount = 0;
  if (!territories || territories.type !== 'FeatureCollection' || !Array.isArray(territories.features)) {
    addError('territories.geojson must be a FeatureCollection');
  } else {
    territoryFeatures = territories.features.length;
    if (territoryFeatures === 0) addError('territories.geojson must contain historical seed snapshots');
    const territoryIds = new Set();
    for (const [index, feature] of territories.features.entries()) {
      const label = isNonEmptyString(feature?.properties?.id)
        ? `territory ${feature.properties.id}`
        : `territories[${index}]`;
      if (!feature || typeof feature !== 'object') {
        addError(`${label} is not an object`);
        continue;
      }
      const properties = feature.properties;
      if (!properties || typeof properties !== 'object') {
        addError(`${label} is missing properties`);
        continue;
      }
      if (!isNonEmptyString(properties.id)) addError(`${label} is missing id`);
      else if (territoryIds.has(properties.id)) addError(`Duplicate territory id: ${properties.id}`);
      else territoryIds.add(properties.id);
      for (const field of [
        'name_zh',
        'name_en',
        'polity_type',
        'fill_color',
        'stroke_color',
        'source_url',
      ]) {
        if (!isNonEmptyString(properties[field])) addError(`${label} has an invalid ${field}`);
      }
      if (isNonEmptyString(properties.polity_type) && !Object.hasOwn(POLITY_TYPE_ZH, properties.polity_type)) {
        addError(`${label} polity_type has no Chinese type mapping: ${properties.polity_type}`);
      }
      for (const overviewError of validateTerritoryOverview(properties.overview_zh, {
        polityType: properties.polity_type,
        layerRole: properties.layer_role,
      })) {
        addError(`${label} ${overviewError}`);
      }
      if (isNonEmptyString(properties.overview_zh)) territoryOverviewCount += 1;
      if (properties.parent_id !== null && !isNonEmptyString(properties.parent_id)) {
        addError(`${label} parent_id must be a non-empty string or null`);
      }
      if (
        properties.layer_role !== undefined &&
        properties.layer_role !== 'territory' &&
        properties.layer_role !== 'internal' &&
        properties.layer_role !== 'land'
      ) {
        addError(`${label} layer_role must be territory, internal, or land`);
      }
      if (!isValidDateString(properties.active_from)) addError(`${label} has invalid active_from`);
      if (properties.active_to !== null && !isValidDateString(properties.active_to)) {
        addError(`${label} has invalid active_to`);
      }
      if (
        isValidDateString(properties.active_from) &&
        (properties.active_from < MIN_DATE || properties.active_from > MAX_DATE)
      ) {
        addError(`${label} active_from is outside ${MIN_DATE}..${MAX_DATE}`);
      }
      if (
        isValidDateString(properties.active_to) &&
        (properties.active_to < MIN_DATE || properties.active_to > MAX_DATE)
      ) {
        addError(`${label} active_to is outside ${MIN_DATE}..${MAX_DATE}`);
      }
      if (
        isValidDateString(properties.active_from) &&
        isValidDateString(properties.active_to) &&
        properties.active_to < properties.active_from
      ) {
        addError(`${label} active_to precedes active_from`);
      }
      if (properties.source_status !== 'seed') {
        addError(`${label} source_status must be seed (schematic / not surveyed)`);
      } else {
        territorySeedCount += 1;
      }
      if (typeof properties.source_url !== 'string') {
        addError(`${label} is missing source_url`);
      } else {
        try {
          const url = new URL(properties.source_url);
          const wikipediaUrl =
            url.protocol === 'https:' &&
            url.hostname === 'en.wikipedia.org' &&
            url.pathname.startsWith('/wiki/');
          const naturalEarthUrl =
            properties.layer_role === 'land' &&
            url.protocol === 'https:' &&
            url.hostname === 'www.naturalearthdata.com';
          if (!wikipediaUrl && !naturalEarthUrl) {
            addError(
              `${label} source_url must be a public English Wikipedia article URL (land fallback may use naturalearthdata.com)`,
            );
          }
        } catch {
          addError(`${label} source_url is not a valid URL`);
        }
      }
      if (
        typeof properties.fill_opacity !== 'number' ||
        !Number.isFinite(properties.fill_opacity) ||
        properties.fill_opacity < 0 ||
        properties.fill_opacity > 1
      ) {
        addError(`${label} fill_opacity must be between 0 and 1`);
      }
      if (
        properties.stroke_opacity !== undefined &&
        (typeof properties.stroke_opacity !== 'number' ||
          !Number.isFinite(properties.stroke_opacity) ||
          properties.stroke_opacity < 0 ||
          properties.stroke_opacity > 1)
      ) {
        addError(`${label} stroke_opacity must be between 0 and 1`);
      }
      if (typeof properties.label_importance !== 'number' || !Number.isFinite(properties.label_importance)) {
        addError(`${label} has invalid label_importance`);
      }
      if (
        typeof properties.min_zoom !== 'number' ||
        typeof properties.max_zoom !== 'number' ||
        !Number.isFinite(properties.min_zoom) ||
        !Number.isFinite(properties.max_zoom) ||
        properties.max_zoom < properties.min_zoom
      ) {
        addError(`${label} has invalid zoom range`);
      }
      for (const [lngField, latField, minLng, maxLng, minLat, maxLat] of [
        ['label_lng', 'label_lat', -180, 180, -90, 90],
      ]) {
        const lng = properties[lngField];
        const lat = properties[latField];
        if (lng !== undefined || lat !== undefined) {
          if (
            typeof lng !== 'number' ||
            typeof lat !== 'number' ||
            !Number.isFinite(lng) ||
            !Number.isFinite(lat) ||
            lng < minLng ||
            lng > maxLng ||
            lat < minLat ||
            lat > maxLat
          ) {
            addError(`${label} has invalid label anchor`);
          }
        }
      }
      if (properties.label_candidates !== undefined) {
        if (
          !Array.isArray(properties.label_candidates) ||
          properties.label_candidates.length === 0 ||
          properties.label_candidates.some(
            (point) =>
              !Array.isArray(point) ||
              point.length !== 2 ||
              typeof point[0] !== 'number' ||
              typeof point[1] !== 'number' ||
              !Number.isFinite(point[0]) ||
              !Number.isFinite(point[1]) ||
              point[0] < -180 ||
              point[0] > 180 ||
              point[1] < -90 ||
              point[1] > 90,
          )
        ) {
          addError(`${label} has invalid label_candidates`);
        }
      }
      const geometry = feature.geometry;
      if (
        !geometry ||
        (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') ||
        !Array.isArray(geometry.coordinates)
      ) {
        addError(`${label} must have Polygon or MultiPolygon geometry`);
      } else {
        const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
        let vertices = 0;
        for (const polygon of polygons) {
          if (!Array.isArray(polygon)) continue;
          for (const ring of polygon) {
            if (Array.isArray(ring)) vertices += ring.length;
          }
        }
        territoryVertexCount += vertices;
        // Very small sovereign polygons (e.g. the 46-vertex NE50m Luxembourg
        // outline) legitimately complete their coastline with fewer vertices;
        // the aggregate vertex floor and per-feature density tests still guard
        // the large historical polities against coarse hulls.
        if (vertices < 40) {
          addError(`${label} geometry is too coarse for refined Natural Earth 50m seed (${vertices} vertices)`);
        }
      }
    }
    if (territoryFeatures > 0 && territoryVertexCount < 50000) {
      addError(`territories.geojson is too coarse overall (${territoryVertexCount} vertices; need dense 50m coastlines)`);
    }
    const uncovered = [];
    for (let year = 1600; year <= 2025; year += 1) {
      const covered = territories.features.some((feature) => {
        const properties = feature?.properties;
        if (!properties || !isValidDateString(properties.active_from)) return false;
        const from = Number(properties.active_from.slice(0, 4));
        const to = properties.active_to ? Number(properties.active_to.slice(0, 4)) : 2025;
        return year >= from && year <= to;
      });
      if (!covered) uncovered.push(year);
    }
    if (uncovered.length > 0) {
      addError(`territories.geojson has no snapshot for years: ${uncovered.slice(0, 7).join(', ')}${uncovered.length > 7 ? '…' : ''}`);
    }
  }

  const stats = {
    totalEvents: events.length,
    totalPlaces: placesSafe.length,
    keyPlaces: keyPlacesSafe.length,
    countryCounts,
    alaskaEventCount: regionalQuality.alaskaEvents,
    hawaiiEventCount: regionalQuality.hawaiiEvents,
    duplicateEventCandidates: duplicateEventCandidates.length,
    categoryCounts,
    sourceStatusCounts,
    seedCount: sourceStatusCounts.seed ?? 0,
    verifiedCount: sourceStatusCounts.verified ?? 0,
    uniqueSourceUrls: new Set(events.map((event) => event.source_url)).size,
    keyPlaceEventCounts,
    earliest,
    latest,
    countryFeatures: countries?.features?.length ?? 0,
    territoryFeatures,
  territorySeedCount,
    territoryVertexCount,
    territoryOverviewCount,
    optionalFieldCoverage: {
      datePrecision: events.filter((event) => event?.date_precision !== undefined).length,
      subcategory: events.filter((event) => isNonEmptyString(event?.subcategory)).length,
      contextZh: events.filter((event) => isNonEmptyString(event?.context_zh)).length,
      significanceZh: events.filter((event) => isNonEmptyString(event?.significance_zh)).length,
      keyPeopleNonEmpty: events.filter((event) => Array.isArray(event?.key_people) && event.key_people.length > 0).length,
      tagsNonEmpty: events.filter((event) => Array.isArray(event?.tags) && event.tags.length > 0).length,
      relatedEventIdsNonEmpty: events.filter((event) => Array.isArray(event?.related_event_ids) && event.related_event_ids.length > 0).length,
      sourcePublisher: events.filter((event) => isNonEmptyString(event?.source_publisher)).length,
      verifiedAt: events.filter((event) => isNonEmptyString(event?.verified_at)).length,
    },
  };
  return { ok: errors.length === 0, errors, stats };
}
