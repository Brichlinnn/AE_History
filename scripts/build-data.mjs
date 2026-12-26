import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { places as placeDefinitions } from './sources/places.mjs';
import { ukEvents } from './sources/events-uk.mjs';
import { usEarlyEvents } from './sources/events-us-early.mjs';
import { usModernEvents } from './sources/events-us-modern.mjs';
import { sharedEvents } from './sources/events-shared.mjs';
import { placeHistory } from './sources/placeHistory.mjs';
import { territories } from './sources/territories.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = path.join(root, 'data');

export const KEY_PLACE_ORDER = [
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
  'oxford',
  'cambridge',
  'jamestown',
  'gettysburg',
];

const COUNTRIES = new Set(['UK', 'US', 'BOTH', 'OTHER']);
const CATEGORIES = new Set([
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
]);
const SOURCE_STATUSES = new Set(['verified', 'seed']);
const DATE_PRECISIONS = new Set(['day', 'month', 'year', 'era']);
const OPTIONAL_METADATA_KEYS = new Set([
  'date_precision',
  'subcategory',
  'context_zh',
  'significance_zh',
  'key_people',
  'tags',
  'related_event_ids',
  'source_publisher',
  'source_status',
  'verified_at',
  'historical_affiliation',
]);
const MIN_DATE = '1600-01-01';
const MAX_DATE = '2025-12-31';

function fail(message) {
  throw new Error(message);
}

function isValidDateString(dateString) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function wikipediaUrl(articleTitle) {
  const underscored = articleTitle.replaceAll(' ', '_');
  return (
    'https://en.wikipedia.org/wiki/' +
    encodeURIComponent(underscored)
      .replace(/%2F/g, '/')
      .replace(/%3A/g, ':')
      .replace(/%28/g, '(')
      .replace(/%29/g, ')')
      .replace(/%27/g, "'")
      .replace(/%2C/g, ',')
  );
}

function buildEvents() {
  const raw = [
    ...ukEvents.map((tuple) => ({ tuple, file: 'events-uk.mjs' })),
    ...usEarlyEvents.map((tuple) => ({ tuple, file: 'events-us-early.mjs' })),
    ...usModernEvents.map((tuple) => ({ tuple, file: 'events-us-modern.mjs' })),
    ...sharedEvents.map((tuple) => ({ tuple, file: 'events-shared.mjs' })),
  ];
  const placeById = new Map(placeDefinitions.map((place) => [place.id, place]));
  const seenIds = new Set();
  const events = raw.map(({ tuple, file }) => {
    if (!Array.isArray(tuple) || (tuple.length !== 11 && tuple.length !== 12)) {
      fail(`Invalid tuple in ${file}: ${JSON.stringify(tuple)}`);
    }
    const [
      id,
      dateStart,
      dateEnd,
      placeId,
      country,
      category,
      importance,
      titleZh,
      titleEn,
      summaryZh,
      sourceTitle,
    ] = tuple;
    const where = `${file} :: ${String(id)}`;
    const metadata = tuple.length === 12 ? tuple[11] : {};
    if (metadata === null || typeof metadata !== 'object' || Array.isArray(metadata)) {
      fail(`Optional metadata must be an object at ${where}`);
    }
    for (const key of Object.keys(metadata)) {
      if (!OPTIONAL_METADATA_KEYS.has(key)) fail(`Unknown optional metadata key "${key}" at ${where}`);
    }
    const optionalText = (field) => {
      const value = metadata[field];
      if (value === undefined || value === null) return null;
      if (typeof value !== 'string' || value.trim().length === 0) {
        fail(`Invalid optional ${field} at ${where}`);
      }
      return value.trim();
    };
    const optionalStringList = (field) => {
      const value = metadata[field];
      if (value === undefined) return [];
      if (!Array.isArray(value) || value.some((item) => typeof item !== 'string' || item.trim().length === 0)) {
        fail(`Optional ${field} must be an array of non-empty strings at ${where}`);
      }
      const normalized = value.map((item) => item.trim());
      if (new Set(normalized).size !== normalized.length) {
        fail(`Optional ${field} contains duplicates at ${where}`);
      }
      return normalized;
    };
    const datePrecision = metadata.date_precision ?? 'day';
    if (!DATE_PRECISIONS.has(datePrecision)) fail(`Invalid date_precision at ${where}: ${datePrecision}`);
    const sourceStatus = metadata.source_status ?? 'seed';
    const verifiedAt = metadata.verified_at ?? null;
    if (verifiedAt !== null && !isValidDateString(verifiedAt)) {
      fail(`Invalid verified_at at ${where}: ${verifiedAt}`);
    }
    if (sourceStatus === 'verified' && verifiedAt === null) {
      fail(`verified event requires verified_at at ${where}`);
    }
    if (sourceStatus === 'seed' && verifiedAt !== null) {
      fail(`seed event must not carry verified_at at ${where}`);
    }
    const rawPublisher = metadata.source_publisher ?? 'Wikipedia';
    if (typeof rawPublisher !== 'string' || rawPublisher.trim().length === 0) {
      fail(`Invalid source_publisher at ${where}`);
    }
    const sourcePublisher = rawPublisher.trim();
    const historicalAffiliation = optionalText('historical_affiliation');
    if (sourceStatus === 'verified' && sourcePublisher === 'Wikipedia') {
      fail(`Wikipedia alone cannot be the publisher of a verified event at ${where}`);
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) fail(`Invalid id at ${where}`);
    if (seenIds.has(id)) fail(`Duplicate event id: ${id}`);
    seenIds.add(id);
    if (!isValidDateString(dateStart)) fail(`Invalid start date at ${where}: ${dateStart}`);
    if (dateStart < MIN_DATE || dateStart > MAX_DATE) fail(`Start date out of range at ${where}`);
    if (dateEnd !== null) {
      if (!isValidDateString(dateEnd) || dateEnd < dateStart || dateEnd > MAX_DATE) {
        fail(`Invalid end date at ${where}: ${dateEnd}`);
      }
    }
    const place = placeById.get(placeId);
    if (!place) fail(`Unknown place "${placeId}" at ${where}`);
    if (!COUNTRIES.has(country)) fail(`Invalid country at ${where}: ${country}`);
    if (!CATEGORIES.has(category)) fail(`Invalid category at ${where}: ${category}`);
    if (!Number.isInteger(importance) || importance < 1 || importance > 5) fail(`Invalid importance at ${where}`);
    for (const [field, value] of Object.entries({ titleZh, titleEn, summaryZh, sourceTitle })) {
      if (typeof value !== 'string' || value.trim().length === 0) fail(`Missing ${field} at ${where}`);
    }
    if (!SOURCE_STATUSES.has(sourceStatus)) fail(`Invalid source status at ${where}`);
    return {
      id,
      date_start: dateStart,
      date_end: dateEnd,
      date_precision: datePrecision,
      place_id: placeId,
      lat: place.lat,
      lon: place.lon,
      country,
      title_zh: titleZh,
      title_en: titleEn,
      summary_zh: summaryZh,
      context_zh: optionalText('context_zh'),
      significance_zh: optionalText('significance_zh'),
      category,
      subcategory: optionalText('subcategory'),
      importance,
      key_people: optionalStringList('key_people'),
      tags: optionalStringList('tags'),
      related_event_ids: optionalStringList('related_event_ids'),
      source_url: wikipediaUrl(sourceTitle),
      source_title: sourceTitle,
      source_publisher: sourcePublisher,
      source_status: sourceStatus,
      verified_at: verifiedAt,
      historical_affiliation: historicalAffiliation,
    };
  });

  const eventIds = new Set(events.map((event) => event.id));
  for (const event of events) {
    for (const relatedId of event.related_event_ids) {
      if (relatedId === event.id) fail(`Event ${event.id} cannot reference itself in related_event_ids`);
      if (!eventIds.has(relatedId)) fail(`Event ${event.id} references unknown related_event_id ${relatedId}`);
    }
  }

  events.sort((a, b) => {
    if (a.date_start !== b.date_start) return a.date_start < b.date_start ? -1 : 1;
    if (a.importance !== b.importance) return b.importance - a.importance;
    return a.id.localeCompare(b.id);
  });
  return events;
}

function writeJson(fileName, value) {
  fs.mkdirSync(dataDirectory, { recursive: true });
  fs.writeFileSync(path.join(dataDirectory, fileName), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function main() {
  const events = buildEvents();
  const keyPlaceIds = new Set(KEY_PLACE_ORDER);
  for (const id of keyPlaceIds) {
    if (!placeDefinitions.some((place) => place.id === id && place.key_place === true)) {
      fail(`Key place ${id} is missing from places.mjs or not marked key_place`);
    }
  }
  for (const place of placeDefinitions) {
    if (place.key_place && !keyPlaceIds.has(place.id)) fail(`Place ${place.id} is key_place but not in KEY_PLACE_ORDER`);
    if (keyPlaceIds.has(place.id) && !place.key_place) fail(`Key place ${place.id} must have key_place: true`);
  }

  const usedPlaceIds = new Set(events.map((event) => event.place_id));
  for (const id of keyPlaceIds) usedPlaceIds.add(id);
  const placeById = new Map(placeDefinitions.map((place) => [place.id, place]));
  const orderedPlaces = [];
  for (const id of KEY_PLACE_ORDER) orderedPlaces.push(placeById.get(id));
  for (const place of placeDefinitions) {
    if (!keyPlaceIds.has(place.id) && usedPlaceIds.has(place.id)) orderedPlaces.push(place);
  }
  for (const placeId of usedPlaceIds) {
    if (!placeById.has(placeId)) fail(`No gazetteer entry for used place ${placeId}`);
  }
  const places = orderedPlaces.map((place) => {
    const history = placeHistory[place.id];
    return {
      id: place.id,
      name_zh: place.name_zh,
      name_en: place.name_en,
      lat: place.lat,
      lon: place.lon,
      key_place: Boolean(place.key_place),
      aliases: place.aliases,
      founded_year: history?.founded_year ?? null,
      active_from: history?.active_from ?? null,
      active_to: history?.active_to ?? null,
      historical_names: history?.historical_names ?? [],
    };
  });
  const keyPlaces = KEY_PLACE_ORDER.map((id) => ({ id, active_from: null, active_to: null }));

  for (const fileName of ['countries.geojson', 'territories.geojson']) {
    const filePath = path.join(dataDirectory, fileName);
    if (!fs.existsSync(filePath) && fileName === 'countries.geojson') {
      fail('data/countries.geojson is missing. Download Natural Earth 110m countries before building data.');
    }
  }

  writeJson('events.json', events);
  writeJson('places.json', places);
  writeJson('key_places.json', keyPlaces);
  writeJson('territories.geojson', territories);

  const byCountry = {};
  const byCategory = {};
  const byKeyPlace = {};
  for (const event of events) {
    byCountry[event.country] = (byCountry[event.country] ?? 0) + 1;
    byCategory[event.category] = (byCategory[event.category] ?? 0) + 1;
  }
  for (const id of KEY_PLACE_ORDER) {
    byKeyPlace[id] = events.filter((event) => event.place_id === id).length;
  }
  const dates = events.map((event) => event.date_start).sort();
  console.log(`Wrote ${events.length} events, ${places.length} places, ${keyPlaces.length} key places.`);
  console.log(`Historical territories: ${territories.features.length} simplified seed features.`);
  console.log('Countries:', JSON.stringify(byCountry));
  console.log('Categories:', JSON.stringify(byCategory));
  console.log('Date range:', dates[0], '→', dates[dates.length - 1]);
  console.log('Key place event counts:', JSON.stringify(byKeyPlace));
  for (const id of KEY_PLACE_ORDER) {
    if (byKeyPlace[id] < 3) fail(`Key place ${id} has fewer than 3 events (${byKeyPlace[id]})`);
  }
  if (events.length < 200) fail('Fewer than 200 events generated');
  if ((byCountry.UK ?? 0) < 80 || (byCountry.US ?? 0) < 80) fail('UK/US event count below 80');
  for (const category of CATEGORIES) {
    if (!byCategory[category]) fail(`Category without events: ${category}`);
  }
}

main();
