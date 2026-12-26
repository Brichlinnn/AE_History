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
  if (!territories || territories.type !== 'FeatureCollection' || !Array.isArray(territories.features)) {
    addError('territories.geojson must be a FeatureCollection');
  }

  const stats = {
    totalEvents: events.length,
    totalPlaces: placesSafe.length,
    keyPlaces: keyPlacesSafe.length,
    countryCounts,
    categoryCounts,
    sourceStatusCounts,
    seedCount: sourceStatusCounts.seed ?? 0,
    verifiedCount: sourceStatusCounts.verified ?? 0,
    uniqueSourceUrls: new Set(events.map((event) => event.source_url)).size,
    keyPlaceEventCounts,
    earliest,
    latest,
    countryFeatures: countries?.features?.length ?? 0,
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
