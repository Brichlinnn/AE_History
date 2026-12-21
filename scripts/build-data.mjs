import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { places as placeDefinitions } from './sources/places.mjs';
import { ukEvents } from './sources/events-uk.mjs';
import { usEarlyEvents } from './sources/events-us-early.mjs';
import { usModernEvents } from './sources/events-us-modern.mjs';
import { sharedEvents } from './sources/events-shared.mjs';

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
    if (!Array.isArray(tuple) || tuple.length !== 11) fail(`Invalid tuple in ${file}: ${JSON.stringify(tuple)}`);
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
      sourceStatus = 'seed',
    ] = tuple;
    const where = `${file} :: ${String(id)}`;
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
      place_id: placeId,
      lat: place.lat,
      lon: place.lon,
      country,
      title_zh: titleZh,
      title_en: titleEn,
      summary_zh: summaryZh,
      category,
      importance,
      source_url: wikipediaUrl(sourceTitle),
      source_title: sourceTitle,
      source_status: sourceStatus,
    };
  });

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
  const places = orderedPlaces.map((place) => ({
    id: place.id,
    name_zh: place.name_zh,
    name_en: place.name_en,
    lat: place.lat,
    lon: place.lon,
    key_place: Boolean(place.key_place),
    aliases: place.aliases,
  }));
  const keyPlaces = KEY_PLACE_ORDER.map((id) => ({ id, active_from: null, active_to: null }));
  const territories = { type: 'FeatureCollection', name: 'atlas_historical_territories_seed', features: [] };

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
