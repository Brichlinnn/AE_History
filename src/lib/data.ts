import type {
  AtlasData,
  HistoryEvent,
  KeyPlace,
  Place,
} from '../types/historyAtlas';

const REQUIRED_DATA_FILES = [
  'events.json',
  'places.json',
  'key_places.json',
  'countries.geojson',
  'territories.geojson',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

const DATE_PRECISIONS = ['day', 'month', 'year', 'era'];

function isOptionalNullableString(value: unknown): boolean {
  return value === undefined || value === null || isString(value);
}

function isOptionalStringArray(value: unknown): boolean {
  return value === undefined || (Array.isArray(value) && value.every((item) => isString(item)));
}

function isFeatureCollection(value: unknown): boolean {
  return isRecord(value) && value.type === 'FeatureCollection' && Array.isArray(value.features);
}

function isHistoryEvent(value: unknown): value is HistoryEvent {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.date_start) &&
    (value.date_end === null || isString(value.date_end)) &&
    isString(value.place_id) &&
    isFiniteNumber(value.lat) &&
    isFiniteNumber(value.lon) &&
    isString(value.country) &&
    isString(value.title_zh) &&
    isString(value.title_en) &&
    isString(value.summary_zh) &&
    isString(value.category) &&
    isFiniteNumber(value.importance) &&
    isString(value.source_url) &&
    isString(value.source_title) &&
    (value.source_status === 'verified' || value.source_status === 'seed') &&
    (value.date_precision === undefined ||
      (typeof value.date_precision === 'string' && DATE_PRECISIONS.includes(value.date_precision))) &&
    isOptionalNullableString(value.subcategory) &&
    isOptionalNullableString(value.context_zh) &&
    isOptionalNullableString(value.significance_zh) &&
    isOptionalStringArray(value.key_people) &&
    isOptionalStringArray(value.tags) &&
    isOptionalStringArray(value.related_event_ids) &&
    isOptionalNullableString(value.source_publisher) &&
    isOptionalNullableString(value.verified_at) &&
    isOptionalNullableString(value.historical_affiliation)
  );
}

function isPlace(value: unknown): value is Place {
  if (!isRecord(value)) return false;
  const baseValid =
    isString(value.id) &&
    isString(value.name_zh) &&
    isString(value.name_en) &&
    isFiniteNumber(value.lat) &&
    isFiniteNumber(value.lon) &&
    typeof value.key_place === 'boolean' &&
    Array.isArray(value.aliases);
  if (!baseValid) return false;
  if (
    value.founded_year !== undefined &&
    value.founded_year !== null &&
    (!isFiniteNumber(value.founded_year) || !Number.isInteger(value.founded_year))
  ) {
    return false;
  }
  for (const field of ['active_from', 'active_to']) {
    const candidate = value[field];
    if (candidate !== undefined && candidate !== null && !isString(candidate)) return false;
  }
  if (value.historical_names !== undefined) {
    if (
      !Array.isArray(value.historical_names) ||
      !value.historical_names.every(
        (entry) =>
          isRecord(entry) &&
          isString(entry.name_zh) &&
          isString(entry.name_en) &&
          isFiniteNumber(entry.from_year) &&
          (entry.to_year === null || isFiniteNumber(entry.to_year)),
      )
    ) {
      return false;
    }
  }
  return true;
}

function isKeyPlace(value: unknown): value is KeyPlace {
  return (
    isRecord(value) &&
    isString(value.id) &&
    (value.active_from === null || isString(value.active_from)) &&
    (value.active_to === null || isString(value.active_to))
  );
}

/**
 * The only renderer entry point for bundled data: every file crosses the
 * contextBridge via window.historyAtlas.readData(fileName).
 */
export async function loadBundledAtlasData(): Promise<AtlasData> {
  const bridge = window.historyAtlas;
  if (!bridge || typeof bridge.readData !== 'function') {
    throw new Error('预加载数据桥不可用（window.historyAtlas.readData 缺失）');
  }
  const [eventsRaw, placesRaw, keyPlacesRaw, countriesRaw, territoriesRaw] = await Promise.all(
    REQUIRED_DATA_FILES.map((fileName) => bridge.readData(fileName)),
  );
  if (!Array.isArray(eventsRaw) || eventsRaw.length === 0 || !eventsRaw.every(isHistoryEvent)) {
    throw new Error('events.json 数据结构不完整或格式错误');
  }
  if (!Array.isArray(placesRaw) || placesRaw.length === 0 || !placesRaw.every(isPlace)) {
    throw new Error('places.json 数据结构不完整或格式错误');
  }
  if (!Array.isArray(keyPlacesRaw) || keyPlacesRaw.length === 0 || !keyPlacesRaw.every(isKeyPlace)) {
    throw new Error('key_places.json 数据结构不完整或格式错误');
  }
  if (!isFeatureCollection(countriesRaw)) throw new Error('countries.geojson 不是有效的 FeatureCollection');
  if (!isFeatureCollection(territoriesRaw)) throw new Error('territories.geojson 不是有效的 FeatureCollection');
  return {
    events: eventsRaw,
    places: placesRaw,
    keyPlaces: keyPlacesRaw,
    countries: countriesRaw,
    territories: territoriesRaw,
  } as AtlasData;
}
