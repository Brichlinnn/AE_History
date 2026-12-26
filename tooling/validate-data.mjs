#!/usr/bin/env node
/**
 * Local data-governance validator for the offline atlas bundle.
 *
 * Run: node tooling/validate-data.mjs
 * Exit code 0 = pass; 1 = at least one validation error.
 * It never uses the network and accepts legacy records that omit the optional
 * governance fields (date_precision defaults to "day" conceptually).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  COUNTRY_CODES,
  DATE_PRECISIONS,
  EVENT_CATEGORIES,
  MAX_DATE,
  MIN_DATE,
  REQUIRED_KEY_PLACE_IDS,
  SOURCE_STATUSES,
  isLastDayOfMonth,
  isValidDateString,
} from '../scripts/lib/validateData.mjs';
import { findDuplicateEventPairs, validateRegionalAffiliations } from '../scripts/lib/eventQuality.mjs';

export const REQUIRED_EVENT_FIELDS = [
  'id',
  'title_zh',
  'title_en',
  'date_start',
  'date_end',
  'place_id',
  'lat',
  'lon',
  'country',
  'category',
  'importance',
  'summary_zh',
  'source_url',
  'source_title',
  'source_status',
];

export const REQUIRED_PLACE_FIELDS = ['id', 'name_zh', 'name_en', 'lat', 'lon', 'key_place', 'aliases'];

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

function countBy(items, getKey) {
  const counts = {};
  for (const item of items) {
    const key = getKey(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function isValidSourceUrlFormat(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.length === 0 || rawUrl.length > 2048 || /\s/.test(rawUrl)) return false;
  try {
    const url = new URL(rawUrl);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      url.hostname.includes('.') &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}

function isValidStoredDate(value) {
  return isValidDateString(value) && value >= MIN_DATE && value <= MAX_DATE;
}

function validateDatePrecision(addError, label, event) {
  const precision = event.date_precision ?? 'day';
  if (!DATE_PRECISIONS.includes(precision)) {
    addError(`${label}: date_precision must be one of ${DATE_PRECISIONS.join(', ')}`);
    return;
  }
  if (!isValidStoredDate(event.date_start)) return;
  if (event.date_end !== null && !isValidStoredDate(event.date_end)) return;
  if (event.date_end !== null && event.date_end < event.date_start) return;
  if (precision === 'month') {
    if (!event.date_start.endsWith('-01')) addError(`${label}: month precision must start on day 01`);
    if (event.date_end === null) addError(`${label}: month precision requires date_end`);
    else if (!isLastDayOfMonth(event.date_end)) {
      addError(`${label}: month precision must end on the last day of a month`);
    }
  } else if (precision === 'year') {
    if (!event.date_start.endsWith('-01-01')) addError(`${label}: year precision must start on January 1`);
    if (event.date_end === null) addError(`${label}: year precision requires date_end`);
    else if (!event.date_end.endsWith('-12-31')) addError(`${label}: year precision must end on December 31`);
  } else if (precision === 'era' && event.date_end === null) {
    addError(`${label}: era precision requires date_end`);
  }
}

function validateOptionalStrings(addError, label, event) {
  for (const field of ['subcategory', 'context_zh', 'significance_zh', 'source_publisher']) {
    if (!hasOwn(event, field)) continue;
    const value = event[field];
    if (value !== null && !isNonEmptyString(value)) addError(`${label}: ${field} must be null or a non-empty string`);
  }
  if (hasOwn(event, 'verified_at')) {
    const value = event.verified_at;
    if (value !== null && !isValidDateString(value)) {
      addError(`${label}: verified_at must be null or an ISO date (YYYY-MM-DD)`);
    }
  }
}

function validateOptionalArrays(addError, label, event, allEventIds) {
  for (const field of ['key_people', 'tags', 'related_event_ids']) {
    if (!hasOwn(event, field)) continue;
    const value = event[field];
    if (!Array.isArray(value) || value.some((item) => !isNonEmptyString(item))) {
      addError(`${label}: ${field} must be an array of non-empty strings`);
      continue;
    }
    if (new Set(value).size !== value.length) addError(`${label}: ${field} contains duplicates`);
    if (field === 'related_event_ids') {
      for (const relatedId of value) {
        if (relatedId === event.id) addError(`${label}: related_event_ids cannot reference itself`);
        else if (!allEventIds.has(relatedId)) {
          addError(`${label}: related_event_ids references unknown event ${relatedId}`);
        }
      }
    }
  }
}

/**
 * Pure validator. Accepts optional governance fields but never requires them;
 * required base fields, URL format, date/coordinate ranges and duplicate ids
 * are enforced independently of the older scripts/lib/validateData.mjs.
 */
export function validateGovernanceData(bundle) {
  const errors = [];
  const addError = (message) => errors.push(message);
  const events = Array.isArray(bundle?.events) ? bundle.events : [];
  const places = Array.isArray(bundle?.places) ? bundle.places : [];
  const keyPlaces = Array.isArray(bundle?.keyPlaces) ? bundle.keyPlaces : [];
  if (!Array.isArray(bundle?.events)) addError('events.json must be an array');
  if (!Array.isArray(bundle?.places)) addError('places.json must be an array');
  if (!Array.isArray(bundle?.keyPlaces)) addError('key_places.json must be an array');

  const placeById = new Map();
  const seenPlaceIds = new Set();
  for (const [index, place] of places.entries()) {
    const label = isRecord(place) && isNonEmptyString(place.id) ? `place ${place.id}` : `places[${index}]`;
    if (!isRecord(place)) {
      addError(`${label}: must be an object`);
      continue;
    }
    for (const field of REQUIRED_PLACE_FIELDS) {
      if (!hasOwn(place, field)) addError(`${label}: missing required field ${field}`);
    }
    for (const field of ['id', 'name_zh', 'name_en']) {
      if (!isNonEmptyString(place[field])) addError(`${label}: ${field} must be a non-empty string`);
    }
    if (!Number.isFinite(place.lat) || place.lat < -90 || place.lat > 90) addError(`${label}: lat out of range`);
    if (!Number.isFinite(place.lon) || place.lon < -180 || place.lon > 180) addError(`${label}: lon out of range`);
    if (typeof place.key_place !== 'boolean') addError(`${label}: key_place must be boolean`);
    if (!Array.isArray(place.aliases) || place.aliases.some((alias) => !isNonEmptyString(alias))) {
      addError(`${label}: aliases must be an array of non-empty strings`);
    }
    if (seenPlaceIds.has(place.id)) addError(`duplicate place id: ${String(place.id)}`);
    seenPlaceIds.add(place.id);
    placeById.set(place.id, place);
  }

  const allEventIds = new Set(events.filter((event) => isRecord(event) && isNonEmptyString(event.id)).map((event) => event.id));
  const seenEventIds = new Set();
  const keyPlaceCounts = new Map(keyPlaces.filter((entry) => isRecord(entry) && isNonEmptyString(entry.id)).map((entry) => [entry.id, 0]));
  let sourceUrlFormatErrors = 0;
  let sourceUrlMissing = 0;
  const sourceHosts = {};
  for (const [index, event] of events.entries()) {
    const label = isRecord(event) && isNonEmptyString(event.id) ? `event ${event.id}` : `events[${index}]`;
    if (!isRecord(event)) {
      addError(`${label}: must be an object`);
      continue;
    }
    for (const field of REQUIRED_EVENT_FIELDS) {
      if (!hasOwn(event, field)) addError(`${label}: missing required field ${field}`);
    }
    if (!isNonEmptyString(event.id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.id)) addError(`${label}: id must be a kebab-case slug`);
    if (seenEventIds.has(event.id)) addError(`duplicate event id: ${String(event.id)}`);
    seenEventIds.add(event.id);
    for (const field of ['title_zh', 'title_en', 'summary_zh', 'source_title']) {
      if (!isNonEmptyString(event[field])) addError(`${label}: ${field} must be a non-empty string`);
    }
    if (!COUNTRY_CODES.includes(event.country)) addError(`${label}: country must be one of ${COUNTRY_CODES.join(', ')}`);
    if (!EVENT_CATEGORIES.includes(event.category)) addError(`${label}: category must be one of ${EVENT_CATEGORIES.join(', ')}`);
    if (!Number.isInteger(event.importance) || event.importance < 1 || event.importance > 5) {
      addError(`${label}: importance must be an integer from 1 to 5`);
    }
    if (!isValidStoredDate(event.date_start)) addError(`${label}: date_start must be a real date within ${MIN_DATE}..${MAX_DATE}`);
    if (event.date_end !== null && !isValidStoredDate(event.date_end)) {
      addError(`${label}: date_end must be null or a real date within ${MIN_DATE}..${MAX_DATE}`);
    }
    if (isValidStoredDate(event.date_start) && isValidStoredDate(event.date_end) && event.date_end < event.date_start) {
      addError(`${label}: date_end precedes date_start`);
    }
    validateDatePrecision(addError, label, event);
    if (!Number.isFinite(event.lat) || event.lat < -90 || event.lat > 90) addError(`${label}: lat out of range (-90..90)`);
    if (!Number.isFinite(event.lon) || event.lon < -180 || event.lon > 180) addError(`${label}: lon out of range (-180..180)`);
    const place = placeById.get(event.place_id);
    if (!place) addError(`${label}: unknown place_id ${String(event.place_id)}`);
    else if (event.lat !== place.lat || event.lon !== place.lon) addError(`${label}: coordinates differ from place ${event.place_id}`);
    if (place?.key_place === true) keyPlaceCounts.set(event.place_id, (keyPlaceCounts.get(event.place_id) ?? 0) + 1);
    validateOptionalStrings(addError, label, event);
    validateOptionalArrays(addError, label, event, allEventIds);

    if (typeof event.source_url !== 'string' || event.source_url.trim().length === 0) {
      sourceUrlMissing += 1;
      addError(`${label}: source_url is required`);
    } else if (!isValidSourceUrlFormat(event.source_url)) {
      sourceUrlFormatErrors += 1;
      addError(`${label}: source_url is not a valid https page URL`);
    } else {
      const host = new URL(event.source_url).hostname.toLowerCase();
      sourceHosts[host] = (sourceHosts[host] ?? 0) + 1;
    }
    if (!SOURCE_STATUSES.includes(event.source_status)) {
      addError(`${label}: source_status must be seed or verified`);
    }
    if (event.source_status === 'verified') {
      if (!isNonEmptyString(event.verified_at)) addError(`${label}: verified event requires verified_at`);
      if (!isNonEmptyString(event.source_publisher)) addError(`${label}: verified event requires source_publisher`);
      else if (event.source_publisher.toLowerCase() === 'wikipedia') {
        addError(`${label}: verified event cannot rely on Wikipedia alone`);
      }
    } else if (event.source_status === 'seed' && event.verified_at) {
      addError(`${label}: seed event must not carry verified_at`);
    }
  }

  const regionalQuality = validateRegionalAffiliations(events);
  for (const message of regionalQuality.errors) addError(message);
  const duplicateEventCandidates = findDuplicateEventPairs(events);
  for (const pair of duplicateEventCandidates) {
    addError(`Duplicate event candidates ${pair.ids.join(' / ')}: ${pair.reasons.join('; ')}`);
  }

  const keyIds = new Set();
  for (const [index, entry] of keyPlaces.entries()) {
    const label = isRecord(entry) && isNonEmptyString(entry.id) ? `key place ${entry.id}` : `key_places[${index}]`;
    if (!isRecord(entry) || !isNonEmptyString(entry.id)) {
      addError(`${label}: must be an object with an id`);
      continue;
    }
    if (keyIds.has(entry.id)) addError(`duplicate key place id: ${entry.id}`);
    keyIds.add(entry.id);
    const place = placeById.get(entry.id);
    if (!place) addError(`${label}: missing from places.json`);
    else if (place.key_place !== true) addError(`${label}: place.key_place must be true`);
    for (const field of ['active_from', 'active_to']) {
      if (hasOwn(entry, field) && entry[field] !== null && !isValidDateString(entry[field])) {
        addError(`${label}: ${field} must be null or an ISO date`);
      }
    }
  }
  for (const place of places) {
    if (place?.key_place === true && !keyIds.has(place.id)) addError(`place ${place.id}: key_place=true but absent from key_places.json`);
  }
  for (const requiredId of REQUIRED_KEY_PLACE_IDS) {
    if (!keyIds.has(requiredId)) addError(`required key place missing: ${requiredId}`);
  }
  if (keyIds.size < 12) addError(`at least 12 key places are required; found ${keyIds.size}`);
  for (const id of keyIds) {
    const count = keyPlaceCounts.get(id) ?? 0;
    if (count < 5) addError(`key place ${id}: must have at least 5 events; found ${count}`);
  }

  const keyPlaceEventCounts = Object.fromEntries([...keyPlaceCounts.entries()].sort(([a], [b]) => a.localeCompare(b)));
  const statusCounts = countBy(events, (event) => event?.source_status);
  const sortedDates = events.map((event) => event?.date_start).filter(isValidStoredDate).sort();
  const optionalFieldCoverage = {
    datePrecision: events.filter((event) => event?.date_precision !== undefined).length,
    subcategory: events.filter((event) => isNonEmptyString(event?.subcategory)).length,
    contextZh: events.filter((event) => isNonEmptyString(event?.context_zh)).length,
    significanceZh: events.filter((event) => isNonEmptyString(event?.significance_zh)).length,
    keyPeopleNonEmpty: events.filter((event) => Array.isArray(event?.key_people) && event.key_people.length > 0).length,
    tagsNonEmpty: events.filter((event) => Array.isArray(event?.tags) && event.tags.length > 0).length,
    relatedEventIdsNonEmpty: events.filter((event) => Array.isArray(event?.related_event_ids) && event.related_event_ids.length > 0).length,
    sourcePublisher: events.filter((event) => isNonEmptyString(event?.source_publisher)).length,
    verifiedAt: events.filter((event) => isNonEmptyString(event?.verified_at)).length,
  };
  const duplicateIdCounts = {
    events: events.length - new Set(events.map((event) => event?.id)).size,
    places: places.length - new Set(places.map((place) => place?.id)).size,
    keyPlaces: keyPlaces.length - new Set(keyPlaces.map((entry) => entry?.id)).size,
  };
  const stats = {
    totalEvents: events.length,
    totalPlaces: places.length,
    keyPlaces: keyIds.size,
    dateRange: { earliest: sortedDates[0] ?? null, latest: sortedDates.at(-1) ?? null },
    sourceUrlMissing,
    sourceUrlFormatErrors,
    uniqueSourceUrls: new Set(events.map((event) => event?.source_url).filter((url) => typeof url === 'string')).size,
    sourceHosts,
    sourceStatusCounts: statusCounts,
    seedWithVerifiedAt: events.filter((event) => event?.source_status === 'seed' && event?.verified_at).length,
    verifiedMissingVerifiedAt: events.filter(
      (event) => event?.source_status === 'verified' && !isNonEmptyString(event?.verified_at),
    ).length,
    duplicateIdCounts,
    alaskaEventCount: regionalQuality.alaskaEvents,
    hawaiiEventCount: regionalQuality.hawaiiEvents,
    duplicateEventCandidates: duplicateEventCandidates.length,
    keyPlaceEventCounts,
    minKeyPlaceEvents: keyPlaceCounts.size > 0 ? Math.min(...keyPlaceCounts.values()) : 0,
    optionalFieldCoverage,
  };
  return { ok: errors.length === 0, errors, stats };
}

function readJson(root, fileName) {
  return JSON.parse(fs.readFileSync(path.join(root, 'data', fileName), 'utf8'));
}

function formatStats(stats) {
  const lines = [
    `events: ${stats.totalEvents}; places: ${stats.totalPlaces}; key_places: ${stats.keyPlaces}`,
    `date range: ${stats.dateRange.earliest ?? '—'} .. ${stats.dateRange.latest ?? '—'}`,
    `duplicate ids: events=${stats.duplicateIdCounts.events}, places=${stats.duplicateIdCounts.places}, key_places=${stats.duplicateIdCounts.keyPlaces}`,
    `editorial duplicates: candidates=${stats.duplicateEventCandidates}; alaskaEvents=${stats.alaskaEventCount}; hawaiiEvents=${stats.hawaiiEventCount}`,
    `source_url: missing=${stats.sourceUrlMissing}, invalidFormat=${stats.sourceUrlFormatErrors}, unique=${stats.uniqueSourceUrls}, hosts=${JSON.stringify(stats.sourceHosts)}`,
    `source_status: ${JSON.stringify(stats.sourceStatusCounts)}; seedWithVerifiedAt=${stats.seedWithVerifiedAt}; verifiedMissingVerifiedAt=${stats.verifiedMissingVerifiedAt}`,
    `optional coverage: date_precision=${stats.optionalFieldCoverage.datePrecision}/${stats.totalEvents}; subcategory=${stats.optionalFieldCoverage.subcategory}; context_zh=${stats.optionalFieldCoverage.contextZh}; significance_zh=${stats.optionalFieldCoverage.significanceZh}; key_people(non-empty)=${stats.optionalFieldCoverage.keyPeopleNonEmpty}; tags(non-empty)=${stats.optionalFieldCoverage.tagsNonEmpty}; related_event_ids(non-empty)=${stats.optionalFieldCoverage.relatedEventIdsNonEmpty}; source_publisher=${stats.optionalFieldCoverage.sourcePublisher}; verified_at(non-empty)=${stats.optionalFieldCoverage.verifiedAt}`,
    `key place coverage: ${stats.keyPlaces} key places; min events=${stats.minKeyPlaceEvents}`,
  ];
  return lines.join('\n');
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const result = validateGovernanceData({
    events: readJson(root, 'events.json'),
    places: readJson(root, 'places.json'),
    keyPlaces: readJson(root, 'key_places.json'),
  });
  if (!result.ok) {
    for (const error of result.errors) console.error(`✗ ${error}`);
    console.error(`Data governance validation failed: ${result.errors.length} error(s).`);
    console.error(formatStats(result.stats));
    process.exitCode = 1;
    return;
  }
  console.log('✓ Data governance validation passed.');
  console.log(formatStats(result.stats));
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
