import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { HistoricalPlaceName, Place } from '../types/historyAtlas';

export interface TerritoryProperties {
  id: string;
  name_zh: string;
  name_en: string;
  /** Optional formal era name shown at city/regional zoom. */
  detail_name_zh?: string;
  detail_name_en?: string;
  detail_min_zoom?: number;
  polity_type: string;
  /** Reader-facing 35–90 character historical summary (generic fallback allowed for undivided land). */
  overview_zh?: string;
  active_from: string;
  active_to: string | null;
  parent_id: string | null;
  /** Internal detail (outline/label only), main polity, or always-on land fallback. */
  layer_role?: 'territory' | 'internal' | 'land';
  fill_color: string;
  fill_opacity: number;
  stroke_color: string;
  stroke_opacity?: number;
  label_importance: number;
  min_zoom: number;
  max_zoom: number;
  source_url: string;
  source_status: 'seed' | 'verified';
  label_lng?: number;
  label_lat?: number;
  label_candidates?: Array<[number, number]>;
  /** Small island-chain point markers for low-zoom visibility (e.g. Hawaii). */
  island_markers?: Array<[number, number]>;
  /** Optional screen-pixel label offset (anchor still on interior land). */
  label_offset?: [number, number];
}

export type TerritoryFeature = Feature<Geometry, TerritoryProperties>;
export type TerritoryCollection = FeatureCollection<Geometry, TerritoryProperties>;

export type MapLabelKind = 'polity' | 'ocean' | 'settlement' | 'indigenous' | 'fallback';

export interface MapLabel {
  id: string;
  name_zh: string;
  name_en: string;
  detail_name_zh?: string;
  detail_name_en?: string;
  detail_min_zoom?: number;
  lngLat: [number, number];
  kind: MapLabelKind;
  label_importance: number;
  min_zoom: number;
  max_zoom: number;
  active_from: string;
  active_to: string | null;
  parent_id: string | null;
  source_status: 'seed' | 'verified';
  layer_role?: 'territory' | 'internal' | 'land';
  offset?: [number, number];
  alternatives?: Array<[number, number]>;
}

export interface HistoricalPlaceDisplayName {
  name_zh: string;
  name_en: string;
  historical: boolean;
}

/**
 * Non-territory labels: seas and a small number of early-modern settlements
 * that are not among the 16 permanent key places. All are decorative seed data.
 */
export const BASE_MAP_LABELS: MapLabel[] = [
  {
    id: 'north-atlantic',
    name_zh: '北大西洋',
    name_en: 'NORTH ATLANTIC OCEAN',
    lngLat: [-38, 34.5],
    kind: 'ocean',
    label_importance: 1.5,
    min_zoom: 1.2,
    max_zoom: 5.8,
    active_from: '1600-01-01',
    active_to: null,
    parent_id: null,
    source_status: 'seed',
  },
  {
    id: 'caribbean-sea',
    name_zh: '加勒比海',
    name_en: 'CARIBBEAN SEA',
    lngLat: [-72, 17],
    kind: 'ocean',
    label_importance: 1.6,
    min_zoom: 1.8,
    max_zoom: 6,
    active_from: '1600-01-01',
    active_to: null,
    parent_id: null,
    source_status: 'seed',
  },
  {
    id: 'gulf-of-mexico',
    name_zh: '墨西哥湾',
    name_en: 'GULF OF MEXICO',
    lngLat: [-90.5, 24.8],
    kind: 'ocean',
    label_importance: 1.4,
    min_zoom: 2.4,
    max_zoom: 6.5,
    active_from: '1600-01-01',
    active_to: null,
    parent_id: null,
    source_status: 'seed',
  },
  {
    id: 'north-sea',
    name_zh: '北海',
    name_en: 'NORTH SEA',
    lngLat: [3.6, 56.3],
    kind: 'ocean',
    label_importance: 1.4,
    min_zoom: 3.1,
    max_zoom: 7,
    active_from: '1600-01-01',
    active_to: null,
    parent_id: null,
    source_status: 'seed',
  },
  {
    id: 'plymouth',
    name_zh: '普利茅斯',
    name_en: 'PLYMOUTH',
    lngLat: [-4.1427, 50.3755],
    kind: 'settlement',
    label_importance: 4.7,
    min_zoom: 2.1,
    max_zoom: 6.2,
    active_from: '1600-01-01',
    active_to: null,
    parent_id: null,
    source_status: 'seed',
    offset: [-4, 38],
    alternatives: [[-4.1427, 50.3755], [-5.0, 50.55], [-5.6, 51.25], [-3.7, 51.15], [-4.9, 51.8]],
  },
  {
    id: 'dublin',
    name_zh: '都柏林',
    name_en: 'DUBLIN',
    lngLat: [-6.2603, 53.3498],
    kind: 'settlement',
    label_importance: 5.3,
    min_zoom: 2.1,
    max_zoom: 6.2,
    active_from: '1600-01-01',
    active_to: '1921-12-31',
    parent_id: null,
    source_status: 'seed',
    offset: [-16, 16],
    alternatives: [[-6.2603, 53.3498], [-7.7, 53.15], [-8.1, 52.5], [-7.0, 52.1], [-7.6, 54.1]],
  },
];

export function getSnapshotYear(dateString: string): number {
  const year = Number(dateString.slice(0, 4));
  return Number.isFinite(year) ? year : 0;
}

export function isYearInRange(year: number, activeFrom: string, activeTo: string | null): boolean {
  const fromYear = getSnapshotYear(activeFrom);
  const toYear = activeTo ? getSnapshotYear(activeTo) : Number.POSITIVE_INFINITY;
  return year >= fromYear && year <= toYear;
}

export function isZoomInRange(zoom: number, minZoom: number, maxZoom: number): boolean {
  return zoom + 1e-9 >= minZoom && zoom <= maxZoom + 1e-9;
}

export function isTerritoryActiveInYear(properties: TerritoryProperties, year: number): boolean {
  return isYearInRange(year, properties.active_from, properties.active_to);
}

/**
 * Year snapshots are deliberately schematic: a feature becomes visible for its
 * active_from calendar year (not a survey-precise timestamp). Zoom never
 * removes a polity polygon: even the lowest overview renders every active
 * regional power. The optional zoom argument is retained for compatibility
 * but intentionally ignored here; zoom only gates label density.
 */
export function selectActiveTerritories(
  collection: FeatureCollection<Geometry, TerritoryProperties | null> | null | undefined,
  year: number,
  _zoom?: number,
): TerritoryFeature[] {
  if (!collection || !Array.isArray(collection.features)) return [];
  return collection.features.filter((feature): feature is TerritoryFeature => {
    const properties = feature.properties;
    if (!properties || typeof properties.id !== 'string') return false;
    if (!isTerritoryActiveInYear(properties, year)) return false;
    return true;
  });
}

function territoryToMapLabel(feature: TerritoryFeature): MapLabel | null {
  const properties = feature.properties;
  if (
    typeof properties.label_lng !== 'number' ||
    typeof properties.label_lat !== 'number' ||
    !Number.isFinite(properties.label_lng) ||
    !Number.isFinite(properties.label_lat)
  ) {
    return null;
  }
  const alternatives = (properties.label_candidates ?? []).filter(
    (point): point is [number, number] =>
      Array.isArray(point) &&
      point.length === 2 &&
      typeof point[0] === 'number' &&
      typeof point[1] === 'number' &&
      Number.isFinite(point[0]) &&
      Number.isFinite(point[1]),
  );
  return {
    id: properties.id,
    name_zh: properties.name_zh,
    name_en: properties.name_en,
    ...(properties.detail_name_en
      ? {
          detail_name_en: properties.detail_name_en,
          detail_name_zh: properties.detail_name_zh ?? properties.name_zh,
          detail_min_zoom: properties.detail_min_zoom ?? 5.3,
        }
      : {}),
    lngLat: [properties.label_lng, properties.label_lat],
    ...(properties.label_offset ? { offset: properties.label_offset } : {}),
    kind:
      properties.polity_type === 'undivided'
        ? 'fallback'
        : properties.polity_type === 'indigenous'
          ? 'indigenous'
          : 'polity',
    label_importance: properties.label_importance,
    min_zoom: properties.min_zoom,
    max_zoom: properties.max_zoom,
    active_from: properties.active_from,
    active_to: properties.active_to,
    parent_id: properties.parent_id,
    source_status: properties.source_status,
    layer_role: properties.layer_role,
    ...(alternatives.length > 1 ? { alternatives } : {}),
  };
}

/** Every label DOM node we may need, independent of the current year/zoom. */
export function getAllMapLabels(collection: FeatureCollection<Geometry, TerritoryProperties | null>): MapLabel[] {
  const labels: MapLabel[] = [];
  for (const feature of collection.features) {
    const properties = feature.properties;
    if (!properties || typeof properties.id !== 'string') continue;
    const label = territoryToMapLabel(feature as TerritoryFeature);
    if (label) labels.push(label);
  }
  labels.push(...BASE_MAP_LABELS);
  return [...new Map(labels.map((label) => [label.id, label])).values()];
}

export function selectMapLabels(
  collection: FeatureCollection<Geometry, TerritoryProperties | null>,
  year: number,
  zoom: number,
): MapLabel[] {
  const labels: MapLabel[] = [];
  for (const feature of selectActiveTerritories(collection, year)) {
    const label = territoryToMapLabel(feature);
    if (label && isZoomInRange(zoom, label.min_zoom, label.max_zoom)) labels.push(label);
  }
  for (const label of BASE_MAP_LABELS) {
    if (!isYearInRange(year, label.active_from, label.active_to)) continue;
    if (!isZoomInRange(zoom, label.min_zoom, label.max_zoom)) continue;
    labels.push(label);
  }
  return labels.sort(
    (left, right) =>
      right.label_importance - left.label_importance || left.id.localeCompare(right.id),
  );
}

function matchesHistoricalName(name: HistoricalPlaceName, year: number): boolean {
  return year >= name.from_year && (name.to_year === null || year <= name.to_year);
}

export function getHistoricalPlaceDisplayName(place: Place, year: number): HistoricalPlaceDisplayName {
  const matches = (place.historical_names ?? [])
    .filter((name) => matchesHistoricalName(name, year))
    .sort((left, right) => right.from_year - left.from_year);
  if (matches.length > 0) {
    return { name_zh: matches[0].name_zh, name_en: matches[0].name_en, historical: true };
  }
  return { name_zh: place.name_zh, name_en: place.name_en, historical: false };
}

/**
 * Missing optional era fields mean legacy places stay visible (backward
 * compatible). With metadata, active_from/active_to win; founded_year is the
 * fallback lower bound when active_from is absent.
 */
export function isPlaceVisibleInYear(place: Place, year: number): boolean {
  const from = place.active_from ?? (typeof place.founded_year === 'number' ? `${place.founded_year}-01-01` : null);
  if (from && year < getSnapshotYear(from)) return false;
  if (place.active_to && year > getSnapshotYear(place.active_to)) return false;
  return true;
}
