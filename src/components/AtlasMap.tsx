import maplibregl, {
  type Map as MapLibreMap,
  type Marker,
  type StyleSpecification,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AlertTriangle, Home, Minus, Plus, RotateCcw } from 'lucide-react';
import type { FeatureCollection, Geometry, GeoJsonProperties, LineString } from 'geojson';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { AutoFocusPhase } from '../lib/eventFocus';
import {
  buildWindowMarkerModel,
  toLngLat,
  type EventMarkerTarget,
} from '../lib/mapMarkers';
import {
  getAllMapLabels,
  getHistoricalPlaceDisplayName,
  getSnapshotYear,
  isPlaceVisibleInYear,
  selectActiveTerritories,
  selectMapLabels,
  type MapLabel,
  type TerritoryCollection,
  type TerritoryFeature,
} from '../lib/historicalMap';
import type { MapLayerState } from '../lib/mapLayerPreferences';
import { buildTerritoryCardModel } from '../lib/territoryCard';
import {
  WASD_PAN_SPEED_PX_PER_SECOND,
  getWasdPanDelta,
  isEditableTarget,
  pressedWasdKeysAttribute,
  resolveWasdKeyDown,
  resolveWasdKeyUp,
  wasdKeyFromCode,
  type WasdKeyCode,
} from '../lib/mapKeyboardPan';
import { isAtlasControlTarget } from '../lib/keyboardScope';
import {
  CAMERA_MAX_ZOOM,
  CAMERA_MIN_ZOOM,
  CAMERA_ZOOM_STEP,
  CAMERA_ZOOM_SETTLE_EPSILON,
  advanceZoomTowards,
  clampTargetZoom,
  isCameraControlAllowed,
  shouldContinueCameraLoop,
  stepTargetZoom,
  zoomDeltaFromWheel,
} from '../lib/mapCameraController';
import {
  formatYearMonthDay,
} from '../lib/time';
import { errorMessage, safeLog } from '../lib/telemetry';
import type { AtlasData, HistoryEvent, Place } from '../types/historyAtlas';

export interface MapFocusTarget {
  lat: number;
  lon: number;
  zoom?: number;
  nonce: number;
  durationMs?: number;
  kind?: 'fly' | 'fit';
  bounds?: [[number, number], [number, number]];
  padding?: number;
  maxZoom?: number;
}

export interface MapFocusPulse {
  events: Array<{ eventId: string; placeId: string }>;
  nonce: number;
  flashCycleMs: number;
  cycles: number;
}

interface MapCameraControllerHandle {
  zoomBy(delta: number): void;
  runNativeAnimation(start: () => void): void;
  syncFromMap(): void;
}

interface AtlasMapProps {
  data: AtlasData;
  windowEvents: HistoryEvent[];
  /** One manual search/dossier target outside the scoped window, pinned only for display/focus. */
  pinnedEvent?: HistoryEvent | null;
  selectedEventId: string | null;
  selectedPlaceId: string | null;
  focusTarget: MapFocusTarget | null;
  focusPulse: MapFocusPulse | null;
  focusPhase: AutoFocusPhase;
  /** Increment to abort any running flight/ease/fit without moving the camera. */
  cameraAbortNonce?: number;
  mapLayers: MapLayerState;
  keyboardPanEnabled?: boolean;
  seedCount: number;
  displayStartDate: string;
  onSelectEvent: (event: HistoryEvent) => void;
  onSelectPlace: (place: Place) => void;
  onOpenSource: (url: string) => Promise<boolean>;
}

interface EventMarkerEntry {
  marker: Marker;
  element: HTMLButtonElement;
}

const HOME_CENTER: [number, number] = [-52, 44];
const HOME_ZOOM = 2.55;
const HOME_BOUNDS: [[number, number], [number, number]] = [
  // True cross-Atlantic camera: the eastern colonies/New France at left through
  // Great Britain and the full western/central European gallery at right
  // (France, Iberia, Low Countries, Prussia, Habsburg, Poland, Scandinavia).
  [-123, 24],
  [28, 61],
];
const UK_BOUNDS: [[number, number], [number, number]] = [
  [-11.5, 49.6],
  [2.7, 61.0],
];
const US_BOUNDS: [[number, number], [number, number]] = [
  // Wider North America view so Alaska (including the Aleutians) and Hawaii
  // are both on screen together with the lower 48.
  [-180, 18],
  [-65, 72],
];
const LOW_ZOOM_THRESHOLD = 4.5;
const PRIORITY_PLACE_IDS = new Set([
  'london',
  'edinburgh',
  'boston',
  'new-york',
  'jamestown',
  'washington-dc',
  'chicago',
  'los-angeles',
  'san-francisco',
]);
const LABEL_POSITIONS: Record<string, 'top' | 'bottom' | 'left' | 'right'> = {
  london: 'right',
  edinburgh: 'right',
  manchester: 'top',
  liverpool: 'left',
  bristol: 'bottom',
  oxford: 'left',
  cambridge: 'right',
  boston: 'right',
  'new-york': 'right',
  philadelphia: 'left',
  'washington-dc': 'bottom',
  chicago: 'top',
  'los-angeles': 'top',
  'san-francisco': 'left',
  jamestown: 'bottom',
  gettysburg: 'left',
};
// These key cities must remain legible even when they share the viewport with
// a country name. Other (secondary) key-place labels may yield to polities.
const HARD_CITY_LABEL_IDS = new Set([...PRIORITY_PLACE_IDS, 'oxford', 'cambridge']);
// At cross-Atlantic/mid zoom, dominant polity names are the primary reading
// layer; city labels only stay where they fit. From regional/city zoom on,
// key/active cities become hard anchors and polity labels must avoid them.
const CITY_LABEL_PROTECT_ZOOM = 5;

type LabelBoundingBox = [number, number, number, number];
interface IndexedTerritoryGeometry {
  bbox: LabelBoundingBox;
  polygons: Array<{ bbox: LabelBoundingBox; rings: number[][][] }>;
}
const territoryGeometryCache = new WeakMap<TerritoryFeature, IndexedTerritoryGeometry | null>();

function ringBoundingBox(ring: number[][]): LabelBoundingBox {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const coordinate of ring) {
    if (coordinate[0] < minX) minX = coordinate[0];
    if (coordinate[0] > maxX) maxX = coordinate[0];
    if (coordinate[1] < minY) minY = coordinate[1];
    if (coordinate[1] > maxY) maxY = coordinate[1];
  }
  return [minX, minY, maxX, maxY];
}

function indexedTerritoryGeometry(feature: TerritoryFeature): IndexedTerritoryGeometry | null {
  const cached = territoryGeometryCache.get(feature);
  if (cached !== undefined) return cached;
  const geometry = feature.geometry;
  let raw: number[][][][];
  if (geometry.type === 'Polygon') raw = [geometry.coordinates as unknown as number[][][]];
  else if (geometry.type === 'MultiPolygon') raw = geometry.coordinates as unknown as number[][][][];
  else {
    territoryGeometryCache.set(feature, null);
    return null;
  }
  const polygons = raw.map((rings) => ({ bbox: ringBoundingBox(rings[0]), rings }));
  const bbox = polygons.reduce<LabelBoundingBox>(
    (acc, polygon) => [
      Math.min(acc[0], polygon.bbox[0]),
      Math.min(acc[1], polygon.bbox[1]),
      Math.max(acc[2], polygon.bbox[2]),
      Math.max(acc[3], polygon.bbox[3]),
    ],
    [Infinity, Infinity, -Infinity, -Infinity],
  );
  const indexed = { bbox, polygons };
  territoryGeometryCache.set(feature, indexed);
  return indexed;
}

function labelPointInRing(point: [number, number], ring: number[][]): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function territoryGeometryContains(feature: TerritoryFeature, point: [number, number]): boolean {
  const indexed = indexedTerritoryGeometry(feature);
  if (!indexed) return false;
  const { bbox } = indexed;
  if (point[0] < bbox[0] || point[0] > bbox[2] || point[1] < bbox[1] || point[1] > bbox[3]) return false;
  return indexed.polygons.some(
    (polygon) =>
      point[0] >= polygon.bbox[0] &&
      point[0] <= polygon.bbox[2] &&
      point[1] >= polygon.bbox[1] &&
      point[1] <= polygon.bbox[3] &&
      labelPointInRing(point, polygon.rings[0]) &&
      !polygon.rings.slice(1).some((hole) => labelPointInRing(point, hole)),
  );
}

function labelBoxAt(
  centerX: number,
  centerY: number,
  width: number,
  height: number,
): { left: number; top: number; right: number; bottom: number } {
  return {
    left: centerX - width / 2 - 1,
    top: centerY - height / 2 - 0.5,
    right: centerX + width / 2 + 1,
    bottom: centerY + height / 2 + 0.5,
  };
}

function buildGraticule(): FeatureCollection<Geometry, GeoJsonProperties> {
  const features: Array<{ type: 'Feature'; properties: Record<string, never>; geometry: LineString }> = [];
  for (let lon = -180; lon <= 180; lon += 15) {
    features.push({
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: [
          [lon, -60],
          [lon, 82],
        ],
      },
    });
  }
  for (let lat = -60; lat <= 75; lat += 15) {
    features.push({
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: [
          [-180, lat],
          [180, lat],
        ],
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

const MODERN_BOUNDARY_LINE_COLOR = '#e6f4ff';
const MODERN_BOUNDARY_GLOW_COLOR = '#06131d';
const MODERN_BOUNDARY_DASH: [number, number] = [5, 4];
const MODERN_BOUNDARY_LINE_WIDTH = [
  'interpolate', ['linear'], ['zoom'],
  1.5, 1.2,
  4, 1.5,
  6, 1.9,
  10, 2.6,
  14, 2.8,
] as never;
const MODERN_BOUNDARY_GLOW_WIDTH = [
  'interpolate', ['linear'], ['zoom'],
  1.5, 3.2,
  6, 3.6,
  10, 4,
] as never;

function buildOfflineStyle(data: AtlasData): StyleSpecification {
  const islandMarkers = new Map<string, [number, number]>();
  for (const feature of (data.territories as unknown as TerritoryCollection).features) {
    for (const marker of feature.properties.island_markers ?? []) {
      islandMarkers.set(`${marker[0].toFixed(2)},${marker[1].toFixed(2)}`, marker);
    }
  }
  const style = {
    version: 8,
    name: 'AngloAmericanHistoryAtlas · Offline Parchment',
    sources: {
      countries: { type: 'geojson', data: data.countries },
      territories: { type: 'geojson', data: data.territories },
      'territory-island-dots': {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [...islandMarkers.values()].map((marker, index) => ({
            type: 'Feature',
            properties: { id: `pacific-island-dot-${index + 1}` },
            geometry: { type: 'Point', coordinates: marker },
          })),
        },
      },
      graticule: { type: 'geojson', data: buildGraticule() },
    },
    layers: [
      {
        id: 'ocean',
        type: 'background',
        paint: { 'background-color': '#091826' },
      },
      {
        id: 'graticule',
        type: 'line',
        source: 'graticule',
        paint: {
          'line-color': '#d8c8a6',
          'line-opacity': 0.065,
          'line-width': 0.6,
          'line-dasharray': [1.2, 5],
        },
      },
      {
        id: 'countries-fill',
        type: 'fill',
        source: 'countries',
        // Always-on warm land base. It sits under the complete Natural Earth
        // land fallback and all historical polities so even tiny islands or
        // coastal slivers cannot show ocean colour.
        paint: {
          'fill-color': '#4b4436',
          'fill-opacity': 1,
        },
      },
      {
        // Complete land fallback (7 dissolved Natural Earth 50m continents),
        // always active 1600–2025. Unmodeled regions are never left dark.
        id: 'territories-land-fill',
        type: 'fill',
        source: 'territories',
        filter: ['==', ['get', 'layer_role'], 'land'],
        paint: {
          'fill-color': ['get', 'fill_color'],
          'fill-opacity': ['get', 'fill_opacity'],
        },
      },
      {
        // Low-contrast diagonal hatch for undivided land. A generated pattern
        // image is registered on map load; fill-color is a subtle fallback.
        id: 'territories-land-hatch',
        type: 'fill',
        source: 'territories',
        filter: ['==', ['get', 'layer_role'], 'land'],
        paint: {
          'fill-color': '#d8c49b',
          'fill-opacity': 0.07,
        },
      },
      {
        // The cross-state early indigenous schematic is a subordinate underlay,
        // below every sovereign polity fill; it can never cover modern USA.
        id: 'territories-indigenous-fill',
        type: 'fill',
        source: 'territories',
        filter: ['all', ['==', ['get', 'layer_role'], 'territory'], ['==', ['get', 'id'], 'indigenous-regions']],
        paint: {
          'fill-color': ['get', 'fill_color'],
          'fill-opacity': ['get', 'fill_opacity'],
        },
      },
      {
        id: 'territories-fill',
        type: 'fill',
        source: 'territories',
        filter: ['==', ['get', 'layer_role'], 'territory'],
        paint: {
          'fill-color': ['get', 'fill_color'],
          'fill-opacity': ['get', 'fill_opacity'],
        },
      },
      {
        id: 'territories-outline',
        type: 'line',
        source: 'territories',
        filter: ['==', ['get', 'layer_role'], 'territory'],
        paint: {
          'line-color': ['get', 'stroke_color'],
          'line-opacity': ['get', 'stroke_opacity'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 1.5, 0.5, 4, 0.9, 8, 1.4],
        },
      },
      {
        // Low-zoom island dots keep tiny Aleutian/Hawaiian islands visible
        // even when their coast polygon is smaller than a screen pixel.
        id: 'territories-island-dots',
        type: 'circle',
        source: 'territory-island-dots',
        paint: {
          'circle-color': '#d8c49b',
          'circle-opacity': 0.92,
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 1.2, 1.6, 2.5, 2.1, 5, 3.0, 8, 4.0],
          'circle-stroke-color': '#091826',
          'circle-stroke-width': 0.65,
        },
      },
      {
        // Internal constituent detail is outline-only and only enters at
        // regional zoom; it never replaces the parent UK/GB polygon fill.
        id: 'territories-internal-outline',
        type: 'line',
        source: 'territories',
        filter: ['==', ['get', 'layer_role'], 'internal'],
        minzoom: 3.8,
        paint: {
          'line-color': ['get', 'stroke_color'],
          'line-opacity': ['get', 'stroke_opacity'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 3.8, 0.35, 5, 0.55, 8, 0.95],
        },
      },
      {
        // Soft dark halo beneath the dashed modern line. It keeps the cool
        // overlay legible over warm historical fills and diagonal hatch.
        id: 'countries-modern-glow',
        type: 'line',
        source: 'countries',
        layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': MODERN_BOUNDARY_GLOW_COLOR,
          'line-width': MODERN_BOUNDARY_GLOW_WIDTH,
          'line-opacity': 0.48,
        },
      },
      {
        // Optional modern reference: bright cool dashed line, default off.
        // Always drawn above historical fills/outlines and below all DOM
        // markers/labels (map labels are DOM overlays above the canvas).
        id: 'countries-outline',
        type: 'line',
        source: 'countries',
        layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': MODERN_BOUNDARY_LINE_COLOR,
          'line-width': MODERN_BOUNDARY_LINE_WIDTH,
          'line-opacity': 0.9,
          'line-dasharray': MODERN_BOUNDARY_DASH,
        },
      },
    ],
  };
  return style as unknown as StyleSpecification;
}

/**
 * Register the subtle diagonal hatch used only by land-fallback polygons.
 * It is generated locally (no sprite/network asset) and softens the "unmodeled
 * land" treatment without competing with historical fills or labels.
 */
function installLandHatchPattern(map: MapLibreMap): void {
  if (map.hasImage('land-fallback-hatch')) return;
  const canvas = document.createElement('canvas');
  canvas.width = 12;
  canvas.height = 12;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.clearRect(0, 0, 12, 12);
  context.strokeStyle = 'rgba(236, 219, 183, 0.17)';
  context.lineWidth = 1;
  for (let offset = -12; offset < 24; offset += 6) {
    context.beginPath();
    context.moveTo(offset, 12);
    context.lineTo(offset + 12, 0);
    context.stroke();
  }
  map.addImage('land-fallback-hatch', context.getImageData(0, 0, 12, 12), { pixelRatio: 1 });
  map.setPaintProperty('territories-land-hatch', 'fill-pattern', 'land-fallback-hatch');
  map.setPaintProperty('territories-land-hatch', 'fill-opacity', 1);
}

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 360;
  }
  return hash;
}

function eventMarkerOffset(placeId: string, index: number, count: number): [number, number] {
  if (count <= 1) return [0, 0];
  const radius = count <= 4 ? 22 : count <= 8 ? 26 : 30;
  const rotation = ((hashString(placeId) % 30) - 15) * (Math.PI / 180);
  const angle = -Math.PI / 2 + (index / count) * Math.PI * 2 + rotation;
  return [Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius)];
}

function createEventMarkerElement(event: HistoryEvent): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = `event-marker country-${event.country.toLowerCase()} importance-${event.importance}`;
  element.dataset.testid = `event-marker-${event.id}`;
  element.dataset.eventId = event.id;
  element.dataset.markerId = `event:${event.id}`;
  element.dataset.placeId = event.place_id;
  element.setAttribute(
    'aria-label',
    `${event.title_zh}（${event.title_en}），${event.date_start}，打开事件详情`,
  );
  const tooltip = document.createElement('span');
  tooltip.className = 'event-marker-tooltip';
  tooltip.setAttribute('aria-hidden', 'true');
  const year = document.createElement('span');
  year.className = 'event-marker-tooltip-year';
  year.textContent = event.date_start.slice(0, 4);
  const label = document.createElement('span');
  label.className = 'event-marker-tooltip-title';
  label.textContent = event.title_en;
  tooltip.append(year, label);
  const pulse = document.createElement('span');
  pulse.className = 'event-marker-pulse';
  pulse.setAttribute('aria-hidden', 'true');
  element.append(pulse, tooltip);
  return element;
}

function createEventClusterElement(
  target: EventMarkerTarget,
  place: Place | undefined,
): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'event-marker event-marker-aggregate';
  const date = target.date ?? '';
  element.dataset.testid = `event-cluster-${target.placeId}-${date}`;
  element.dataset.markerId = target.markerId;
  element.dataset.placeId = target.placeId;
  element.dataset.eventIds = target.eventIds.join(',');
  const placeLabel = place?.name_zh ?? target.placeId;
  element.setAttribute(
    'aria-label',
    `${placeLabel}，${date}，${target.eventIds.length} 个事件，查看该地点事件列表`,
  );
  const pulse = document.createElement('span');
  pulse.className = 'event-marker-pulse';
  pulse.setAttribute('aria-hidden', 'true');
  const badge = document.createElement('span');
  badge.className = 'marker-count-badge';
  badge.dataset.testid = `event-cluster-count-${target.placeId}-${date}`;
  badge.textContent = String(target.eventIds.length);
  badge.setAttribute('aria-hidden', 'true');
  const tooltip = document.createElement('span');
  tooltip.className = 'event-marker-tooltip';
  tooltip.setAttribute('aria-hidden', 'true');
  const year = document.createElement('span');
  year.className = 'event-marker-tooltip-year';
  year.textContent = date;
  const label = document.createElement('span');
  label.className = 'event-marker-tooltip-title';
  label.textContent = `${placeLabel} · ${target.eventIds.length} 个事件`;
  tooltip.append(year, label);
  element.append(pulse, badge, tooltip);
  return element;
}

export function AtlasMap(props: AtlasMapProps): JSX.Element {
  const {
    data,
    windowEvents,
    pinnedEvent = null,
    selectedEventId,
    selectedPlaceId,
    focusTarget,
    focusPulse,
    focusPhase,
    cameraAbortNonce = 0,
    mapLayers,
    keyboardPanEnabled = true,
    seedCount,
    displayStartDate,
    onSelectEvent,
    onSelectPlace,
    onOpenSource,
  } = props;
  const interactionLocked = focusPhase === 'flying' || focusPhase === 'flashing';
  const interactionLockedRef = useRef(interactionLocked);
  interactionLockedRef.current = interactionLocked;

  const shellRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const wasdPressedRef = useRef<Set<WasdKeyCode>>(new Set());
  const cameraTargetZoomRef = useRef<number | null>(null);
  const cameraNativeAnimatingRef = useRef(false);
  const cameraNativeTokenRef = useRef(0);
  const cameraDraggingRef = useRef(false);
  const cameraControllerRef = useRef<MapCameraControllerHandle | null>(null);
  const eventMarkersRef = useRef<globalThis.Map<string, EventMarkerEntry>>(new globalThis.Map());
  const placeMarkersRef = useRef<Marker[]>([]);
  const placeElementsRef = useRef<globalThis.Map<string, HTMLButtonElement>>(new globalThis.Map());
  const mapLabelEntriesRef = useRef<
    globalThis.Map<string, { marker: Marker; element: HTMLDivElement; label: MapLabel }>
  >(new globalThis.Map());
  const fitModeRef = useRef(true);
  const onSelectEventRef = useRef(onSelectEvent);
  const onSelectPlaceRef = useRef(onSelectPlace);
  const [mapReady, setMapReady] = useState(false);
  const [lowZoom, setLowZoom] = useState(true);
  const [mapZoomValue, setMapZoomValue] = useState(HOME_ZOOM);
  const [mapViewEpoch, setMapViewEpoch] = useState(0);
  const [selectedTerritoryId, setSelectedTerritoryId] = useState<string | null>(null);
  const [territorySourceOpen, setTerritorySourceOpen] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  onSelectEventRef.current = onSelectEvent;
  onSelectPlaceRef.current = onSelectPlace;

  const keyPlaces = useMemo(() => {
    const byId = new Map(data.places.map((place) => [place.id, place]));
    return data.keyPlaces
      .map((entry) => byId.get(entry.id))
      .filter((place): place is Place => Boolean(place));
  }, [data.keyPlaces, data.places]);
  const selectedPlaceIdValue = selectedPlaceId;
  const snapshotYear = getSnapshotYear(displayStartDate);
  const visibleKeyPlaces = useMemo(
    () => keyPlaces.filter((place) => isPlaceVisibleInYear(place, snapshotYear)),
    [keyPlaces, snapshotYear],
  );
  const visibleKeyPlaceIds = useMemo(
    () => new Set(visibleKeyPlaces.map((place) => place.id)),
    [visibleKeyPlaces],
  );
  const territoryCollection = data.territories as unknown as TerritoryCollection;
  const activeTerritories = useMemo(
    () => selectActiveTerritories(territoryCollection, snapshotYear),
    [territoryCollection, snapshotYear],
  );
  const allMapLabels = useMemo(() => getAllMapLabels(territoryCollection), [territoryCollection]);
  const territoryFeatureById = useMemo(
    () =>
      new globalThis.Map(
        territoryCollection.features.map((feature) => [feature.properties.id, feature] as const),
      ),
    [territoryCollection],
  );
  const markerEvents = useMemo(
    () =>
      pinnedEvent && !windowEvents.some((event) => event.id === pinnedEvent.id)
        ? [...windowEvents, pinnedEvent]
        : windowEvents,
    [pinnedEvent, windowEvents],
  );
  const markerModel = useMemo(
    () => buildWindowMarkerModel(markerEvents, data.places, { activeKeyPlaceIds: visibleKeyPlaceIds }),
    [markerEvents, data.places, visibleKeyPlaceIds],
  );
  const selectedEventTarget = selectedEventId ? markerModel.eventTargets[selectedEventId] ?? null : null;
  const selectedKeyPlaceId =
    selectedPlaceIdValue ??
    (selectedEventTarget?.kind === 'key-place' ? selectedEventTarget.placeId : null);
  const selectedEventMarkerId =
    selectedEventTarget && selectedEventTarget.kind !== 'key-place'
      ? selectedEventTarget.markerId
      : selectedPlaceIdValue
        ? markerModel.eventMarkers.find((target) => target.placeId === selectedPlaceIdValue)?.markerId ?? null
        : null;
  const selectedEventMarkerIdRef = useRef<string | null>(selectedEventMarkerId);
  selectedEventMarkerIdRef.current = selectedEventMarkerId;
  const windowSignature = markerEvents.map((event) => event.id).join('|');
  const selectedTerritory = selectedTerritoryId
    ? activeTerritories.find((feature) => feature.properties.id === selectedTerritoryId) ?? null
    : null;
  const selectedTerritoryModel = selectedTerritory
    ? buildTerritoryCardModel(selectedTerritory.properties)
    : null;

  useEffect(() => {
    if (selectedEventId || selectedPlaceId) {
      setSelectedTerritoryId(null);
      setTerritorySourceOpen(false);
    }
  }, [selectedEventId, selectedPlaceId]);

  useEffect(() => {
    setTerritorySourceOpen(false);
    if (selectedTerritoryId && !selectedTerritory) setSelectedTerritoryId(null);
  }, [selectedTerritoryId, selectedTerritory]);

  useEffect(() => {
    const handleTerritoryEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !keyboardPanEnabled) return;
      if (territorySourceOpen) {
        event.preventDefault();
        setTerritorySourceOpen(false);
        return;
      }
      if (selectedTerritoryId) {
        event.preventDefault();
        setSelectedTerritoryId(null);
      }
    };
    window.addEventListener('keydown', handleTerritoryEscape);
    return () => window.removeEventListener('keydown', handleTerritoryEscape);
  }, [keyboardPanEnabled, selectedTerritoryId, territorySourceOpen]);

  // Map lifecycle: everything in the style is local GeoJSON, never a remote tile.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    setMapReady(false);
    setLowZoom(true);
    setMapError(null);
    fitModeRef.current = true;
    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container,
        style: buildOfflineStyle(data),
        center: HOME_CENTER,
        zoom: HOME_ZOOM,
        minZoom: 1.2,
        maxZoom: 12,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        // Arrow keys are reserved for the atlas year-stepping shortcut.
        keyboard: false,
        renderWorldCopies: true,
        fadeDuration: 0,
      });
    } catch (error) {
      const message = errorMessage(error);
      setMapError(message);
      safeLog('error', 'map', 'Failed to create MapLibre instance', { message });
      return;
    }
    mapRef.current = map;
    // The unified camera loop owns wheel, double-click, buttons and +/- zoom.
    // Keep only direct-manipulation gestures native; never let MapLibre start a
    // second independent zoom easing that would fight WASD.
    map.scrollZoom.disable();
    map.doubleClickZoom.disable();
    map.boxZoom.disable();

    const updateZoomClass = () => {
      if (!cancelled) setLowZoom(map.getZoom() < LOW_ZOOM_THRESHOLD);
    };
    const failMap = (error: unknown) => {
      const message = errorMessage(error);
      safeLog('error', 'map', 'MapLibre reported an error', { message });
      if (!cancelled) {
        setMapError(message || '地图引擎发生未知错误');
        setMapReady(false);
      }
    };

    map.on('error', (event) => failMap(event.error ?? '地图渲染错误'));
    map.on('zoom', updateZoomClass);
    map.on('dragstart', () => {
      fitModeRef.current = false;
    });
    const markUserZoom = () => {
      fitModeRef.current = false;
    };
    container.addEventListener('wheel', markUserZoom, { passive: true });
    const publishView = () => {
      if (cancelled) return;
      const center = map.getCenter();
      shellRef.current?.setAttribute(
        'data-map-center',
        `${center.lng.toFixed(4)},${center.lat.toFixed(4)}`,
      );
      shellRef.current?.setAttribute('data-map-zoom', map.getZoom().toFixed(3));
      setMapZoomValue(Number(map.getZoom().toFixed(2)));
      setMapViewEpoch((value) => value + 1);
    };
    map.on('moveend', publishView);
    map.on('click', (event) => {
      try {
        // Main polities render above the early indigenous underlay and the
        // pan-continental land fallback; include all three so a click on an
        // undivided/fallback region still opens its reader card. The layer
        // order keeps a sovereign polity on top whenever both cover a point.
        const features = map.queryRenderedFeatures(event.point, {
          layers: ['territories-fill', 'territories-indigenous-fill', 'territories-land-fill'],
        });
        const territoryId = features[0]?.properties?.id;
        setTerritorySourceOpen(false);
        setSelectedTerritoryId(typeof territoryId === 'string' ? territoryId : null);
      } catch {
        // A click during style/teardown must not break camera or marker state.
      }
    });
    map.on('load', () => {
      if (cancelled) return;
      try {
        installLandHatchPattern(map);
      } catch (error) {
        safeLog('warn', 'map', 'Failed to install land fallback hatch pattern', {
          message: errorMessage(error),
        });
      }
      map.resize();
      map.fitBounds(HOME_BOUNDS, { padding: 40, duration: 0 });
      updateZoomClass();
      publishView();
      setMapReady(true);
      setMapError(null);
      safeLog('info', 'map', 'Offline map ready', { zoom: map.getZoom() });
    });

    const resizeObserver = new ResizeObserver(() => {
      if (cancelled) return;
      map.resize();
      if (fitModeRef.current) {
        map.fitBounds(HOME_BOUNDS, { padding: 40, duration: 0 });
        cameraControllerRef.current?.syncFromMap();
      }
      setMapZoomValue(Number(map.getZoom().toFixed(2)));
      setMapViewEpoch((value) => value + 1);
    });
    resizeObserver.observe(container);

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
      container.removeEventListener('wheel', markUserZoom);
      for (const entry of eventMarkersRef.current.values()) {
        try {
          entry.marker.remove();
        } catch {
          // The map itself is about to be disposed.
        }
      }
      eventMarkersRef.current.clear();
      for (const marker of placeMarkersRef.current) {
        try {
          marker.remove();
        } catch {
          // The map itself is about to be disposed.
        }
      }
      placeMarkersRef.current = [];
      for (const { marker } of mapLabelEntriesRef.current.values()) {
        try {
          marker.remove();
        } catch {
          // The map itself is about to be disposed.
        }
      }
      mapLabelEntriesRef.current.clear();
      try {
        map.remove();
      } catch {
        // Ignore disposal errors during window teardown.
      }
      if (mapRef.current === map) mapRef.current = null;
    };
  }, [data, attempt]);

  // Unified camera controller: a single rAF loop merges WASD screen-space
  // panning with a damped targetZoom and applies exactly one jumpTo
  // (center + zoom, preserving bearing/pitch) per frame. MapLibre's independent
  // scrollZoom/doubleClickZoom/boxZoom handlers are disabled in the map lifecycle
  // below; wheel, +/- buttons, keyboard +/- and double-click all feed the same
  // targetZoom. No per-frame stop()/panBy() is ever called.
  useEffect(() => {
    const map = mapRef.current;
    const shell = shellRef.current;
    const pressed = wasdPressedRef.current;
    const container = containerRef.current;
    if (!mapReady || !map || !container || interactionLocked || !keyboardPanEnabled) {
      pressed.clear();
      cameraNativeAnimatingRef.current = false;
      cameraDraggingRef.current = false;
      cameraTargetZoomRef.current = map ? map.getZoom() : null;
      cameraNativeTokenRef.current += 1;
      if (shell) {
        shell.dataset.wasdPressed = '';
        shell.dataset.wasdLoop = 'idle';
        shell.dataset.cameraAnimating = 'false';
        shell.dataset.cameraTargetZoom = map ? map.getZoom().toFixed(3) : '';
      }
      return;
    }

    cameraNativeTokenRef.current += 1;
    cameraNativeAnimatingRef.current = false;
    cameraDraggingRef.current = false;
    let frame: number | null = null;
    let lastTimestamp: number | null = null;
    let isCameraAnimating = false;
    let nativeGestureActive = false;
    cameraTargetZoomRef.current = clampTargetZoom(map.getZoom(), CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM);

    const updateCameraDataset = () => {
      if (!shell) return;
      shell.dataset.wasdPressed = pressedWasdKeysAttribute(pressed);
      shell.dataset.wasdLoop = isCameraAnimating ? 'running' : 'idle';
      shell.dataset.cameraAnimating = isCameraAnimating ? 'true' : 'false';
      shell.dataset.cameraTargetZoom = clampTargetZoom(
        cameraTargetZoomRef.current ?? map.getZoom(),
        CAMERA_MIN_ZOOM,
        CAMERA_MAX_ZOOM,
      ).toFixed(3);
      shell.dataset.wasdSpeed = String(WASD_PAN_SPEED_PX_PER_SECOND);
    };
    const zoomIsConverged = () =>
      Math.abs((cameraTargetZoomRef.current ?? map.getZoom()) - map.getZoom()) <= CAMERA_ZOOM_SETTLE_EPSILON;
    const syncTargetFromMap = () => {
      cameraTargetZoomRef.current = clampTargetZoom(map.getZoom(), CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM);
      updateCameraDataset();
    };
    const stopLoop = () => {
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      lastTimestamp = null;
      isCameraAnimating = false;
      updateCameraDataset();
    };
    const clearKeys = () => {
      pressed.clear();
      updateCameraDataset();
    };
    const resetAllCameraMotion = () => {
      pressed.clear();
      stopLoop();
      cameraTargetZoomRef.current = clampTargetZoom(map.getZoom(), CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM);
      nativeGestureActive = false;
      updateCameraDataset();
    };
    const interruptNativeAnimation = (syncZoom: boolean, stopMap = true) => {
      if (!cameraNativeAnimatingRef.current) return false;
      cameraNativeTokenRef.current += 1;
      cameraNativeAnimatingRef.current = false;
      if (stopMap) {
        try {
          map.stop();
        } catch {
          // Disposal race; the next frame checks mapRef and exits.
        }
      }
      if (syncZoom) syncTargetFromMap();
      return true;
    };

    const tick = (now: number) => {
      frame = null;
      if (mapRef.current !== map || interactionLockedRef.current) {
        lastTimestamp = null;
        isCameraAnimating = false;
        updateCameraDataset();
        return;
      }
      const previous = lastTimestamp;
      lastTimestamp = now;
      const dtMs = previous === null ? 0 : Math.max(0, now - previous);
      const currentZoom = map.getZoom();
      const targetZoom = clampTargetZoom(
        cameraTargetZoomRef.current ?? currentZoom,
        CAMERA_MIN_ZOOM,
        CAMERA_MAX_ZOOM,
      );
      cameraTargetZoomRef.current = targetZoom;
      const zoomAdvance = advanceZoomTowards(currentZoom, targetZoom, dtMs);
      let nextCenter: [number, number] | null = null;
      if (dtMs > 0 && pressed.size > 0) {
        const [dx, dy] = getWasdPanDelta(pressed, dtMs);
        if (dx !== 0 || dy !== 0) {
          const center = map.getCenter();
          const point = map.project(center);
          const next = map.unproject([point.x + dx, point.y + dy]);
          nextCenter = [next.lng, next.lat];
          fitModeRef.current = false;
        }
      }
      const zoomChanged = Math.abs(zoomAdvance.zoom - currentZoom) > 1e-9;
      try {
        if (nextCenter || zoomChanged) {
          // One merged camera write per frame; no stop(), no panBy(), no
          // native easing. Bearing/pitch are carried through untouched.
          map.jumpTo({
            center: nextCenter ?? [map.getCenter().lng, map.getCenter().lat],
            zoom: zoomAdvance.zoom,
            bearing: map.getBearing(),
            pitch: map.getPitch(),
          });
        }
      } catch (error) {
        safeLog('warn', 'map', 'Unified camera frame failed', { message: errorMessage(error) });
        resetAllCameraMotion();
        return;
      }
      const converged = zoomAdvance.converged;
      if (converged) {
        cameraTargetZoomRef.current = clampTargetZoom(map.getZoom(), CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM);
      }
      if (shouldContinueCameraLoop(pressed.size, converged)) {
        frame = requestAnimationFrame(tick);
        isCameraAnimating = true;
        updateCameraDataset();
      } else {
        lastTimestamp = null;
        isCameraAnimating = false;
        updateCameraDataset();
      }
    };
    const ensureLoop = () => {
      if (frame !== null) return;
      lastTimestamp = null;
      isCameraAnimating = true;
      frame = requestAnimationFrame(tick);
      updateCameraDataset();
    };
    const requestZoomDelta = (delta: number) => {
      if (!Number.isFinite(delta) || delta === 0) return;
      if (cameraDraggingRef.current) return;
      interruptNativeAnimation(true);
      nativeGestureActive = false;
      fitModeRef.current = false;
      const base = cameraTargetZoomRef.current ?? map.getZoom();
      cameraTargetZoomRef.current = stepTargetZoom(base, delta, CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM);
      ensureLoop();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const zoomInKey = event.key === '+' || event.key === '=' || event.code === 'NumpadAdd';
      const zoomOutKey = event.key === '-' || event.key === '_' || event.code === 'NumpadSubtract';
      if (zoomInKey || zoomOutKey) {
        if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
        if (
          !isCameraControlAllowed({
            locked: interactionLockedRef.current,
            editable: isEditableTarget(document.activeElement) || isAtlasControlTarget(document.activeElement),
            enabled: true,
            dragging: cameraDraggingRef.current,
          })
        ) {
          return;
        }
        event.preventDefault();
        requestZoomDelta(zoomInKey ? CAMERA_ZOOM_STEP : -CAMERA_ZOOM_STEP);
        return;
      }
      if (!wasdKeyFromCode(event.code)) return;
      if (cameraDraggingRef.current) {
        clearKeys();
        return;
      }
      const wasEmpty = pressed.size === 0;
      const result = resolveWasdKeyDown(pressed, event.code, {
        locked: interactionLockedRef.current,
        editable: isEditableTarget(document.activeElement) || isAtlasControlTarget(document.activeElement),
        repeat: event.repeat,
        modified: event.altKey || event.ctrlKey || event.metaKey,
      });
      pressed.clear();
      for (const key of result.pressed) pressed.add(key);
      if (!result.handled) {
        if (pressed.size === 0) stopLoop();
        else updateCameraDataset();
        return;
      }
      event.preventDefault();
      nativeGestureActive = false;
      fitModeRef.current = false;
      if (wasEmpty && pressed.size > 0) {
        // Once per fresh gesture (never per frame): stop residual native drag
        // inertia / programmatic easing before the custom loop takes over.
        const interrupted = interruptNativeAnimation(true);
        if (!interrupted) {
          try {
            map.stop();
          } catch {
            // Disposal race; the rAF checks mapRef.
          }
        }
      }
      if (pressed.size > 0) ensureLoop();
      else updateCameraDataset();
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (!wasdKeyFromCode(event.code)) return;
      const next = resolveWasdKeyUp(pressed, event.code);
      pressed.clear();
      for (const key of next) pressed.add(key);
      if (pressed.size === 0 && zoomIsConverged()) stopLoop();
      else updateCameraDataset();
    };
    const handleWheel = (event: WheelEvent) => {
      if (
        !isCameraControlAllowed({
          locked: interactionLockedRef.current,
          editable:
            isEditableTarget(document.activeElement) ||
            isEditableTarget(event.target) ||
            isAtlasControlTarget(document.activeElement) ||
            isAtlasControlTarget(event.target),
          enabled: true,
          dragging: cameraDraggingRef.current,
        })
      ) {
        return;
      }
      event.preventDefault();
      const delta = zoomDeltaFromWheel(event.deltaY, event.deltaMode, window.innerHeight);
      if (delta !== 0) requestZoomDelta(delta);
    };
    const handleDoubleClick = (event: MouseEvent) => {
      if (
        !isCameraControlAllowed({
          locked: interactionLockedRef.current,
          editable: isEditableTarget(document.activeElement) || isAtlasControlTarget(document.activeElement),
          enabled: true,
          dragging: cameraDraggingRef.current,
        })
      ) {
        return;
      }
      event.preventDefault();
      requestZoomDelta(CAMERA_ZOOM_STEP);
    };
    const handleMouseDown = (event: MouseEvent) => {
      if (event.button !== 0 || event.ctrlKey) return;
      // MapLibre's jumpTo() resets all native gesture handlers. Stop our loop
      // on pointerdown (before the first drag move) so dragPan can engage;
      // the loop would otherwise reset its pending drag state every frame.
      cameraDraggingRef.current = true;
      nativeGestureActive = false;
      clearKeys();
      stopLoop();
      interruptNativeAnimation(true, false);
      syncTargetFromMap();
    };
    const handleMouseUp = () => {
      if (!cameraDraggingRef.current) return;
      cameraDraggingRef.current = false;
      syncTargetFromMap();
    };
    const handleDragStart = () => {
      clearKeys();
      stopLoop();
      interruptNativeAnimation(true, false);
      cameraDraggingRef.current = true;
      nativeGestureActive = false;
      syncTargetFromMap();
    };
    const handleDragEnd = () => {
      cameraDraggingRef.current = false;
      syncTargetFromMap();
    };
    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length < 1) return;
      nativeGestureActive = event.touches.length >= 2;
      cameraDraggingRef.current = true;
      clearKeys();
      stopLoop();
      interruptNativeAnimation(true, false);
      syncTargetFromMap();
    };
    const handleTouchEnd = (event: TouchEvent) => {
      if (event.touches.length !== 0) return;
      if (!cameraDraggingRef.current && !nativeGestureActive) return;
      cameraDraggingRef.current = false;
      syncTargetFromMap();
    };
    const handleZoomEnd = () => {
      if (nativeGestureActive && !isCameraAnimating) syncTargetFromMap();
    };
    const handleExternalMoveEnd = () => {
      // Manual search/place/event flyTo animations are not exclusive focus
      // locks and do not go through zoomBy(). Resync the shared target when
      // such an external camera change settles, otherwise the next +/wheel
      // step would pull the camera back to the pre-jump target zoom.
      if (
        isCameraAnimating ||
        cameraNativeAnimatingRef.current ||
        nativeGestureActive ||
        cameraDraggingRef.current
      ) {
        return;
      }
      syncTargetFromMap();
    };
    const handleFocusIn = (event: FocusEvent) => {
      if (!isEditableTarget(event.target) && !isAtlasControlTarget(event.target)) return;
      clearKeys();
      if (zoomIsConverged()) stopLoop();
      else updateCameraDataset();
    };
    const handleBlur = () => resetAllCameraMotion();
    const handleVisibility = () => {
      if (document.hidden) resetAllCameraMotion();
    };

    const controller: MapCameraControllerHandle = {
      zoomBy: (delta) => {
        if (interactionLockedRef.current) return;
        requestZoomDelta(delta);
      },
      runNativeAnimation: (start) => {
        pressed.clear();
        stopLoop();
        nativeGestureActive = false;
        cameraDraggingRef.current = false;
        cameraNativeTokenRef.current += 1;
        const token = cameraNativeTokenRef.current;
        cameraNativeAnimatingRef.current = true;
        cameraTargetZoomRef.current = clampTargetZoom(map.getZoom(), CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM);
        updateCameraDataset();
        const finishNativeAnimation = () => {
          if (cameraNativeTokenRef.current !== token) return;
          if (!cameraNativeAnimatingRef.current) return;
          cameraNativeAnimatingRef.current = false;
          syncTargetFromMap();
        };
        start();
        if (cameraNativeTokenRef.current !== token) return;
        // Register after start(): fitBounds stops a previous animation first,
        // and that synchronous moveend must not consume the new animation's
        // completion callback. Reduced-motion/duration-0 fits finish now.
        if (map.isMoving()) map.once('moveend', finishNativeAnimation);
        else finishNativeAnimation();
      },
      syncFromMap: syncTargetFromMap,
    };
    cameraControllerRef.current = controller;
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('focusin', handleFocusIn);
    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('dblclick', handleDoubleClick);
    container.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    map.on('dragstart', handleDragStart);
    map.on('dragend', handleDragEnd);
    map.on('zoomend', handleZoomEnd);
    map.on('moveend', handleExternalMoveEnd);
    updateCameraDataset();

    return () => {
      cameraNativeTokenRef.current += 1;
      cameraNativeAnimatingRef.current = false;
      cameraDraggingRef.current = false;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('focusin', handleFocusIn);
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('dblclick', handleDoubleClick);
      container.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      container.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      map.off('dragstart', handleDragStart);
      map.off('dragend', handleDragEnd);
      map.off('zoomend', handleZoomEnd);
      map.off('moveend', handleExternalMoveEnd);
      resetAllCameraMotion();
      if (cameraControllerRef.current === controller) cameraControllerRef.current = null;
    };
  }, [attempt, interactionLocked, keyboardPanEnabled, mapReady]);
  // All possible historical labels are local DOM markers: no glyph PBF, font
  // file or online tile is ever requested. Visibility is driven by year, zoom
  // and a lightweight collision pass below.
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    const entries = new globalThis.Map<string, { marker: Marker; element: HTMLDivElement; label: MapLabel }>();
    for (const label of allMapLabels) {
      const element = document.createElement('div');
      element.className = `map-label map-label-${label.kind}`;
      element.dataset.testid = `map-label-${label.id}`;
      element.dataset.mapLabel = label.id;
  element.dataset.labelKind = label.kind;
  element.dataset.labelRole = label.layer_role ?? 'base';
      element.dataset.labelImportance = String(label.label_importance);
      element.dataset.labelYearFrom = label.active_from.slice(0, 4);
      element.dataset.labelYearTo = label.active_to ? label.active_to.slice(0, 4) : '';
      element.dataset.minZoom = String(label.min_zoom);
      element.dataset.maxZoom = String(label.max_zoom);
      element.dataset.visible = 'false';
      element.style.display = 'none';
      element.setAttribute('aria-hidden', 'true');
      const english = document.createElement('span');
      english.className = 'map-label-en';
      english.textContent = label.name_en.toUpperCase();
      const chinese = document.createElement('span');
      chinese.className = 'map-label-zh';
      chinese.textContent = label.name_zh;
      element.append(english, chinese);
      const marker = new maplibregl.Marker({
        element,
        anchor: 'center',
        offset: label.offset ?? [0, 0],
      })
        .setLngLat(label.lngLat)
        .addTo(map);
      entries.set(label.id, { marker, element, label });
    }
    mapLabelEntriesRef.current = entries;
    return () => {
      for (const { marker } of entries.values()) {
        try {
          marker.remove();
        } catch {
          // Map already disposed.
        }
      }
      if (mapLabelEntriesRef.current === entries) mapLabelEntriesRef.current = new globalThis.Map();
    };
  }, [mapReady, attempt, allMapLabels]);

  // Key place markers follow their era metadata: future-founded cities are
  // hidden, and the surviving primary marker uses its period name.
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    const markers: Marker[] = [];
    const elements = new globalThis.Map<string, HTMLButtonElement>();

    for (const place of visibleKeyPlaces) {
      const coordinates = toLngLat(place.lat, place.lon);
      if (!coordinates) continue; // Invalid coordinates are warned by the marker-model effect.
      const displayName = getHistoricalPlaceDisplayName(place, snapshotYear);
      const eventCount = markerModel.keyPlaceEventCounts[place.id] ?? 0;
      const eventIds = markerModel.keyPlaceEventIds[place.id] ?? [];
      const element = document.createElement('button');
      element.type = 'button';
      element.className = 'key-place-marker';
      element.dataset.testid = `key-place-${place.id}`;
      element.dataset.placeId = place.id;
      element.dataset.priority = PRIORITY_PLACE_IDS.has(place.id) ? 'true' : 'false';
      element.dataset.labelPosition = LABEL_POSITIONS[place.id] ?? 'top';
      element.dataset.windowEventCount = String(eventCount);
      element.dataset.windowEventIds = eventIds.join(',');
      element.dataset.displayNameEn = displayName.name_en;
      element.dataset.historicalName = displayName.historical ? 'true' : 'false';
      element.dataset.foundedYear = place.founded_year == null ? '' : String(place.founded_year);
      const hasWindowEvent = eventCount > 0;
      if (hasWindowEvent) element.classList.add('is-active');
      if (selectedKeyPlaceId === place.id) element.classList.add('is-selected');
      element.setAttribute(
        'aria-label',
        `${displayName.name_zh}（${displayName.name_en}）${hasWindowEvent ? `，当前窗口有 ${eventCount} 个事件` : ''}，查看该地点全部事件`,
      );
      const dot = document.createElement('span');
      dot.className = 'key-place-dot';
      dot.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.className = 'key-place-label';
      label.textContent = place.id === 'washington-dc' ? '华盛顿' : displayName.name_zh;
      element.append(dot, label);
      if (eventCount > 0) {
        const badge = document.createElement('span');
        badge.className = 'marker-count-badge key-place-count';
        badge.dataset.testid = `place-count-${place.id}`;
        badge.textContent = String(eventCount);
        badge.setAttribute('aria-hidden', 'true');
        element.append(badge);
      }
      element.addEventListener('click', (event) => {
        event.stopPropagation();
        onSelectPlaceRef.current(place);
      });
      const marker = new maplibregl.Marker({
        element,
        anchor: 'center',
        offset: [0, 0],
      })
        .setLngLat([coordinates.lng, coordinates.lat])
        .addTo(map);
      markers.push(marker);
      elements.set(place.id, element);
    }
    placeMarkersRef.current = markers;
    placeElementsRef.current = elements;
    return () => {
      for (const marker of markers) {
        try {
          marker.remove();
        } catch {
          // Map already disposed.
        }
      }
      if (placeMarkersRef.current === markers) placeMarkersRef.current = [];
      if (placeElementsRef.current === elements) placeElementsRef.current = new globalThis.Map();
    };
  }, [mapReady, visibleKeyPlaces, markerModel, selectedKeyPlaceId, snapshotYear, attempt]);

  // Diff non-key primary markers by markerId. Events associated with a key
  // place never get an independent event dot; they live on the permanent key
  // place marker (highlight, pulse ring and count badge).
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    const markers = eventMarkersRef.current;
    const visibleIds = new Set(markerModel.eventMarkers.map((target) => target.markerId));
    for (const [markerId, entry] of markers) {
      if (visibleIds.has(markerId)) continue;
      try {
        entry.marker.remove();
      } catch {
        // Ignore a marker that was already detached.
      }
      markers.delete(markerId);
    }

    const eventById = new globalThis.Map(data.events.map((event) => [event.id, event]));
    const placeById = new globalThis.Map(data.places.map((place) => [place.id, place]));
    const groups = new globalThis.Map<string, EventMarkerTarget[]>();
    for (const target of markerModel.eventMarkers) {
      const group = groups.get(target.placeId);
      if (group) group.push(target);
      else groups.set(target.placeId, [target]);
    }

    for (const [placeId, group] of groups) {
      group.forEach((target, index) => {
        let entry = markers.get(target.markerId);
        if (!entry) {
          let element: HTMLButtonElement;
          if (target.kind === 'event-cluster') {
            const place = placeById.get(target.placeId);
            const primaryEvent = eventById.get(target.eventIds[0]);
            element = createEventClusterElement(target, place);
            element.addEventListener('click', (clickEvent) => {
              clickEvent.stopPropagation();
              if (place) onSelectPlaceRef.current(place);
              else if (primaryEvent) onSelectEventRef.current(primaryEvent);
            });
          } else {
            const event = eventById.get(target.eventIds[0]);
            if (!event) return;
            element = createEventMarkerElement(event);
            element.addEventListener('click', (clickEvent) => {
              clickEvent.stopPropagation();
              onSelectEventRef.current(event);
            });
          }
          if (target.markerId === selectedEventMarkerIdRef.current) element.classList.add('is-selected');
          const marker = new maplibregl.Marker({ element, anchor: 'center' })
            .setLngLat([target.lngLat.lng, target.lngLat.lat])
            .addTo(map);
          entry = { marker, element };
          markers.set(target.markerId, entry);
        }
        entry.marker.setLngLat([target.lngLat.lng, target.lngLat.lat]);
        entry.marker.setOffset(group.length > 1 ? eventMarkerOffset(placeId, index, group.length) : [0, 0]);
        entry.element.classList.toggle('is-selected', target.markerId === selectedEventMarkerIdRef.current);
      });
    }
  }, [mapReady, markerModel, attempt, data.events, data.places]);

  useEffect(() => {
    for (const [markerId, entry] of eventMarkersRef.current) {
      entry.element.classList.toggle('is-selected', markerId === selectedEventMarkerId);
    }
  }, [selectedEventMarkerId, mapReady, markerModel]);

  useEffect(() => {
    if (markerModel.skippedEventIds.length === 0 && markerModel.invalidKeyPlaceIds.length === 0) return;
    safeLog('warn', 'map', 'Skipping map markers with invalid coordinates', {
      eventIds: markerModel.skippedEventIds,
      keyPlaceIds: markerModel.invalidKeyPlaceIds,
    });
  }, [markerModel]);

  // Pulse targets come from the same marker model that renders the DOM: a
  // key-place event flashes its merged permanent marker only; non-key events
  // flash their standalone/aggregate primary marker. Duplicate targets (for
  // example two same-day events on one key place) collapse to one pulse.
  useEffect(() => {
    if (!mapReady) return;
    const clearFlash = (element: HTMLButtonElement) => {
      element.classList.remove('is-focus-flash');
      delete element.dataset.focusFlashNonce;
      delete element.dataset.focusFlashCycles;
      element.style.removeProperty('--event-focus-flash-ms');
    };
    for (const element of placeElementsRef.current.values()) {
      if (element.classList.contains('is-focus-flash')) clearFlash(element);
    }
    for (const entry of eventMarkersRef.current.values()) {
      if (entry.element.classList.contains('is-focus-flash')) clearFlash(entry.element);
    }
    if (!focusPulse) return;

    const targets = new Set<HTMLButtonElement>();
    const targetPlaceIds = new Set<string>();
    const isGroup = focusPulse.events.length > 1;
    for (const item of focusPulse.events) {
      const markerTarget = markerModel.eventTargets[item.eventId];
      if (!markerTarget) continue;
      targetPlaceIds.add(markerTarget.placeId);
      if (markerTarget.kind === 'key-place') {
        const placeElement = placeElementsRef.current.get(markerTarget.placeId);
        if (placeElement) targets.add(placeElement);
      } else {
        const eventElement = eventMarkersRef.current.get(markerTarget.markerId)?.element;
        if (eventElement) targets.add(eventElement);
      }
    }
    const targetKinds = [
      ...new Set(
        [...targets].map((element) =>
          element.classList.contains('key-place-marker') ? 'key-place' : 'event-marker',
        ),
      ),
    ];
    const eventIds = [...new Set(focusPulse.events.map((item) => item.eventId))];
    const placeIds = [...targetPlaceIds];
    const primaryEventId = focusPulse.events[0]?.eventId ?? '';
    const primaryTarget = primaryEventId ? markerModel.eventTargets[primaryEventId] : undefined;
    const primaryPlaceId = primaryTarget?.placeId ?? focusPulse.events[0]?.placeId ?? '';
    const shell = shellRef.current;
    if (shell) {
      shell.dataset.lastFocusEvent = primaryEventId;
      shell.dataset.lastFocusEventIds = eventIds.join(',');
      shell.dataset.lastFocusPlace = primaryPlaceId;
      shell.dataset.lastFocusPlaceIds = placeIds.join(',');
      shell.dataset.lastFocusFlashMs = String(focusPulse.flashCycleMs);
      shell.dataset.lastFocusFlashCycles = String(focusPulse.cycles);
      shell.dataset.lastFocusTarget = isGroup
        ? 'group'
        : targetKinds.includes('key-place')
          ? 'key-place'
          : targetKinds.includes('event-marker')
            ? 'event-marker'
            : 'none';
      shell.dataset.lastFocusTargets = targetKinds.join(',');
      shell.dataset.lastFocusTargetCount = String(targets.size);
    }
    for (const target of targets) {
      target.dataset.focusFlashNonce = String(focusPulse.nonce);
      target.dataset.focusFlashCycles = String(focusPulse.cycles);
      target.style.setProperty('--event-focus-flash-ms', `${focusPulse.flashCycleMs}ms`);
      target.classList.add('is-focus-flash');
    }
  }, [focusPulse, mapReady, markerModel, windowSignature]);

  // Historical polygons are filtered by the current year snapshot only.
  // Zoom never removes an active polity; it only changes label density.
  // The 50m countries geometry is always the warm land base; its outlines are a
  // separate, default-off dotted modern reference so they never fight history.
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    try {
      const territoryVisibility = mapLayers.territories ? 'visible' : 'none';
      map.setLayoutProperty('territories-indigenous-fill', 'visibility', territoryVisibility);
      map.setLayoutProperty('territories-fill', 'visibility', territoryVisibility);
      map.setLayoutProperty('territories-outline', 'visibility', territoryVisibility);
      map.setLayoutProperty('territories-internal-outline', 'visibility', territoryVisibility);
      const modernVisibility = mapLayers.modernBoundaries ? 'visible' : 'none';
      map.setLayoutProperty('countries-modern-glow', 'visibility', modernVisibility);
      map.setLayoutProperty('countries-outline', 'visibility', modernVisibility);
      const shell = shellRef.current;
      if (shell) {
        const layered = map.getStyle().layers.map((layer) => layer.id);
        shell.setAttribute('data-modern-boundary-layer-order', layered.join(','));
        shell.setAttribute('data-modern-boundary-line-visible', String(map.getLayoutProperty('countries-outline', 'visibility') ?? 'none'));
        shell.setAttribute('data-modern-boundary-glow-visible', String(map.getLayoutProperty('countries-modern-glow', 'visibility') ?? 'none'));
        shell.setAttribute('data-modern-boundary-style', JSON.stringify({
          lineColor: map.getPaintProperty('countries-outline', 'line-color'),
          lineOpacity: map.getPaintProperty('countries-outline', 'line-opacity'),
          lineWidth: map.getPaintProperty('countries-outline', 'line-width'),
          lineDash: map.getPaintProperty('countries-outline', 'line-dasharray'),
          glowColor: map.getPaintProperty('countries-modern-glow', 'line-color'),
          glowOpacity: map.getPaintProperty('countries-modern-glow', 'line-opacity'),
          glowWidth: map.getPaintProperty('countries-modern-glow', 'line-width'),
        }));
      }
    } catch (error) {
      safeLog('warn', 'map', 'Failed to apply map layer visibility', { message: errorMessage(error) });
    }
  }, [mapReady, mapLayers, attempt]);

  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    const mainFeatures = activeTerritories.filter((feature) => feature.properties.layer_role === 'territory');
    const indigenousFeatures = mainFeatures.filter((feature) => feature.properties.id === 'indigenous-regions');
    const sovereignFeatures = mainFeatures.filter((feature) => feature.properties.id !== 'indigenous-regions');
    const detailFeatures = activeTerritories.filter((feature) => feature.properties.layer_role === 'internal');
    const landFeatures = activeTerritories.filter((feature) => feature.properties.layer_role === 'land');
    const ids = mainFeatures.map((feature) => feature.properties.id);
    const detailIds = detailFeatures.map((feature) => feature.properties.id);
    const landIds = landFeatures.map((feature) => feature.properties.id);
    const sovereignFilter = (
      sovereignFeatures.length > 0
        ? ['in', ['get', 'id'], ['literal', sovereignFeatures.map((feature) => feature.properties.id)]]
        : ['==', ['get', 'id'], '__no_sovereign_snapshot__']
    ) as never;
    const indigenousFilter = (
      indigenousFeatures.length > 0
        ? ['in', ['get', 'id'], ['literal', indigenousFeatures.map((feature) => feature.properties.id)]]
        : ['==', ['get', 'id'], '__no_indigenous_overlay__']
    ) as never;
    const detailFilter = (
      detailIds.length > 0
        ? ['in', ['get', 'id'], ['literal', detailIds]]
        : ['==', ['get', 'id'], '__no_internal_detail__']
    ) as never;
    const landFilter = (
      landIds.length > 0
        ? ['in', ['get', 'id'], ['literal', landIds]]
        : ['==', ['get', 'id'], '__no_land_fallback__']
    ) as never;
    try {
      map.setFilter('territories-fill', sovereignFilter);
      map.setFilter('territories-outline', sovereignFilter);
      map.setFilter('territories-indigenous-fill', indigenousFilter);
      map.setFilter('territories-internal-outline', detailFilter);
      map.setFilter('territories-land-fill', landFilter);
      map.setFilter('territories-land-hatch', landFilter);
    } catch (error) {
      safeLog('warn', 'map', 'Failed to apply historical territory filter', { message: errorMessage(error) });
    }
    const shell = shellRef.current;
    if (shell) {
      shell.dataset.activeTerritoryIds = ids.join(',');
      shell.dataset.activeTerritoryCount = String(ids.length);
      shell.dataset.activeInternalRegionIds = detailIds.join(',');
      shell.dataset.activeInternalRegionCount = String(detailIds.length);
      shell.dataset.activeLandFallbackIds = landIds.join(',');
      shell.dataset.activeLandFallbackCount = String(landIds.length);
      shell.dataset.activeIndigenousOverlayIds = indigenousFeatures.map((feature) => feature.properties.id).join(',');
      shell.dataset.activeIndigenousOverlayCount = String(indigenousFeatures.length);
      const markerKeys = new Set<string>();
      for (const feature of territoryCollection.features) {
        for (const marker of feature.properties.island_markers ?? []) {
          markerKeys.add(`${marker[0].toFixed(2)},${marker[1].toFixed(2)}`);
        }
      }
      shell.dataset.islandMarkerCount = String(markerKeys.size);
    }
  }, [mapReady, activeTerritories, mapLayers.territories, attempt, territoryCollection]);

  // DOM-label collision pass. Labels are low-z-index and pointer-events:none;
  // this pass additionally hides a label when it would cover an event / key
  // place marker, pulse area or another visible label. No glyph/tile download.
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    const container = containerRef.current;
    const shell = shellRef.current;
    const entries = mapLabelEntriesRef.current;
    if (!map || !container || !shell) return;
    let frame: number | null = null;
    let timer: number | null = null;
    const update = () => {
      frame = null;
      if (mapLabelEntriesRef.current !== entries) return;
      for (const entry of entries.values()) {
        entry.element.style.display = 'none';
        entry.element.style.visibility = 'hidden';
        entry.element.dataset.visible = 'false';
        delete entry.element.dataset.collision;
        delete entry.element.dataset.anchorIndex;
        delete entry.element.dataset.anchorMode;
        delete entry.element.dataset.collisionAttempts;
      }
      for (const marker of container.querySelectorAll<HTMLElement>('.key-place-marker')) {
        delete marker.dataset.labelCollapsed;
      }
      shell.dataset.mapLabelYear = String(snapshotYear);
      shell.dataset.mapLabelLayer = mapLayers.labels ? 'on' : 'off';
      if (!mapLayers.labels) {
        shell.dataset.visibleMapLabels = '0';
        return;
      }
      const zoom = map.getZoom();
      const labels = selectMapLabels(territoryCollection, snapshotYear, zoom);
      const occupied: Array<{ left: number; top: number; right: number; bottom: number; source: string }> = [];
      const softCityLabels: Array<{
        marker: HTMLElement;
        element: HTMLElement;
        rect: { left: number; top: number; right: number; bottom: number };
        source: string;
      }> = [];
      const containerRect = container.getBoundingClientRect();
      const reserve = (element: HTMLElement, pad: number, source: string) => {
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        occupied.push({
          left: rect.left - containerRect.left - pad,
          top: rect.top - containerRect.top - pad,
          right: rect.right - containerRect.left + pad,
          bottom: rect.bottom - containerRect.top + pad,
          source,
        });
      };
      for (const keyMarker of container.querySelectorAll<HTMLElement>('.key-place-marker')) {
        const markerStyle = getComputedStyle(keyMarker);
        if (markerStyle.visibility === 'hidden' || markerStyle.opacity === '0') continue;
        const dot = keyMarker.querySelector<HTMLElement>('.key-place-dot');
        const keyLabel = keyMarker.querySelector<HTMLElement>('.key-place-label');
        if (dot) {
          reserve(
            dot,
            keyMarker.classList.contains('is-focus-flash') ? 18 : 1.5,
            `marker:${keyMarker.dataset.testid ?? 'key-place'}`,
          );
        }
        if (keyLabel && keyLabel.offsetWidth > 0) {
          const labelStyle = getComputedStyle(keyLabel);
          if (labelStyle.visibility === 'hidden' || labelStyle.opacity === '0') continue;
          const raw = keyLabel.getBoundingClientRect();
          const rect = {
            left: raw.left - containerRect.left - 1.5,
            top: raw.top - containerRect.top - 1.5,
            right: raw.right - containerRect.left + 1.5,
            bottom: raw.bottom - containerRect.top + 1.5,
          };
          const placeId = keyMarker.dataset.placeId ?? '';
          const hardCityLabel =
            keyMarker.classList.contains('is-selected') ||
            keyMarker.classList.contains('is-focus-flash') ||
            (zoom >= CITY_LABEL_PROTECT_ZOOM &&
              (HARD_CITY_LABEL_IDS.has(placeId) ||
                keyMarker.dataset.priority === 'true' ||
                keyMarker.classList.contains('is-active')));
          const source = `key-label:${keyMarker.dataset.testid ?? 'key-place'}`;
          if (hardCityLabel) occupied.push({ ...rect, source });
          else softCityLabels.push({ marker: keyMarker, element: keyLabel, rect, source });
        }
      }
      for (const element of container.querySelectorAll<HTMLElement>('.event-marker')) {
        reserve(
          element,
          element.classList.contains('is-focus-flash') ? 20 : 4,
          `marker:${element.dataset.testid ?? element.className}`,
        );
      }
      for (const element of shell.querySelectorAll<HTMLElement>(
        '.epoch-plaque, .map-controls, .map-region-switch, .seed-corner-notice, .territory-note',
      )) {
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) continue;
        occupied.push({
          left: rect.left - containerRect.left,
          top: rect.top - containerRect.top,
          right: rect.right - containerRect.left,
          bottom: rect.bottom - containerRect.top,
          source: `ui:${element.className}`,
        });
      }
      const viewportWidth = container.clientWidth;
      const viewportHeight = container.clientHeight;
      const isBoxBlocked = (box: { left: number; top: number; right: number; bottom: number }) =>
        box.right > viewportWidth ||
        box.left < 0 ||
        box.bottom > viewportHeight ||
        box.top < 0 ||
        occupied.some(
          (rect) =>
            box.left < rect.right &&
            box.right > rect.left &&
            box.top < rect.bottom &&
            box.bottom > rect.top,
        );
      const findDynamicAnchor = (
        feature: TerritoryFeature,
        width: number,
        height: number,
        offset: [number, number] = [0, 0],
      ): {
        box: { left: number; top: number; right: number; bottom: number };
        centerX: number;
        centerY: number;
        lngLat: [number, number];
        grid: string;
      } | null => {
        const pad = 7;
        const minX = width / 2 + pad;
        const maxX = viewportWidth - width / 2 - pad;
        const minY = height / 2 + pad;
        const maxY = viewportHeight - height / 2 - pad;
        if (maxX < minX || maxY < minY) return null;
        const centerX = viewportWidth / 2;
        const centerY = viewportHeight / 2;
        for (const [cols, rows, label] of [
          [9, 7, 'coarse'],
          [17, 11, 'fine'],
        ] as const) {
          const points: Array<{ x: number; y: number }> = [];
          for (let row = 0; row < rows; row += 1) {
            for (let col = 0; col < cols; col += 1) {
              points.push({
                x: minX + ((maxX - minX) * col) / (cols - 1),
                y: minY + ((maxY - minY) * row) / (rows - 1),
              });
            }
          }
          // Prefer the middle of the visible area, then fill the rest of the
          // viewport grid. This is stable per camera position and gives a
          // country label a real on-land anchor whenever any of its land is
          // visible, even if all precomputed centroid/subregion anchors left
          // the viewport during a deep zoom/pan.
          points.sort(
            (a, b) =>
              Math.abs(a.x - centerX) + Math.abs(a.y - centerY) -
              (Math.abs(b.x - centerX) + Math.abs(b.y - centerY)),
          );
          for (const point of points) {
            const box = labelBoxAt(point.x + offset[0], point.y + offset[1], width, height);
            if (isBoxBlocked(box)) continue;
            const lngLat = map.unproject([point.x, point.y]);
            if (!territoryGeometryContains(feature, [lngLat.lng, lngLat.lat])) continue;
            return {
              box,
              centerX: point.x,
              centerY: point.y,
              lngLat: [lngLat.lng, lngLat.lat],
              grid: label,
            };
          }
        }
        return null;
      };
      let dynamicAnchorCount = 0;
      let visibleCount = 0;
      for (const label of labels) {
        const entry = entries.get(label.id);
        if (!entry) continue;
        const { element } = entry;
        const useDetailName =
          Boolean(label.detail_name_en) && zoom + 1e-9 >= (label.detail_min_zoom ?? 5.3);
        const displayEn = useDetailName ? label.detail_name_en! : label.name_en;
        const displayZh = useDetailName ? label.detail_name_zh ?? label.name_zh : label.name_zh;
        const englishNode = element.querySelector<HTMLElement>('.map-label-en');
        const chineseNode = element.querySelector<HTMLElement>('.map-label-zh');
        if (englishNode && englishNode.textContent !== displayEn) englishNode.textContent = displayEn;
        if (chineseNode && chineseNode.textContent !== displayZh) chineseNode.textContent = displayZh;
        element.style.display = 'flex';
        element.style.visibility = 'hidden';
        const width = element.offsetWidth;
        const height = element.offsetHeight;
        if (!width || !height) {
          element.style.display = 'none';
          continue;
        }
        const candidates = label.alternatives?.length ? label.alternatives : [label.lngLat];
        let chosen: {
          box: { left: number; top: number; right: number; bottom: number };
          index: string;
          lngLat: [number, number];
          anchorMode: 'candidate' | 'dynamic';
        } | null = null;
        let lastCollision = 'no-candidate';
        const attempts: string[] = [];
        for (const [index, candidate] of candidates.entries()) {
          const projected = map.project(candidate);
          const offset = label.offset ?? [0, 0];
          const box = labelBoxAt(projected.x + offset[0], projected.y + offset[1], width, height);
          const blocking = occupied.find(
            (rect) =>
              box.left < rect.right &&
              box.right > rect.left &&
              box.top < rect.bottom &&
              box.bottom > rect.top,
          );
          if (
            box.right > viewportWidth ||
            box.left < 0 ||
            box.bottom > viewportHeight ||
            box.top < 0 ||
            blocking
          ) {
            lastCollision = `${blocking ? blocking.source : 'out-of-viewport'}@candidate-${index}`;
            attempts.push(lastCollision);
            continue;
          }
          chosen = { box, index: String(index), lngLat: candidate, anchorMode: 'candidate' };
          break;
        }
        if (!chosen && label.kind !== 'ocean' && label.kind !== 'settlement') {
          const feature = territoryFeatureById.get(label.id);
          if (feature) {
            const dynamic = findDynamicAnchor(feature, width, height, label.offset);
            if (dynamic) {
              chosen = {
                box: dynamic.box,
                index: `dynamic-${dynamic.grid}`,
                lngLat: dynamic.lngLat,
                anchorMode: 'dynamic',
              };
              dynamicAnchorCount += 1;
            } else {
              attempts.push('dynamic-no-fit');
            }
          }
        }
        if (!chosen) {
          element.dataset.collision = lastCollision;
          element.dataset.collisionAttempts = attempts.join('|');
          element.style.display = 'none';
          continue;
        }
        const { box } = chosen;
        entry.marker.setLngLat(chosen.lngLat);
        element.dataset.anchorIndex = chosen.index;
        element.dataset.anchorMode = chosen.anchorMode;
        element.dataset.collisionAttempts = attempts.join('|');
        element.style.visibility = 'visible';
        element.dataset.visible = 'true';
        visibleCount += 1;
        occupied.push({
          left: box.left - 2,
          top: box.top - 1.5,
          right: box.right + 2,
          bottom: box.bottom + 1.5,
          source: `label:${label.id}`,
        });
      }
      // Hard priority/active cities were reserved before polity labels. All
      // other city labels are placed last: they stay when they fit and yield
      // (CSS visibility hidden, not removed) when a country/region label needs
      // the space. Hover/focus/selection can still reveal a collapsed label.
      for (const city of softCityLabels) {
        const blocked = occupied.some(
          (rect) =>
            city.rect.left < rect.right &&
            city.rect.right > rect.left &&
            city.rect.top < rect.bottom &&
            city.rect.bottom > rect.top,
        );
        if (blocked) city.marker.dataset.labelCollapsed = 'true';
        else occupied.push({ ...city.rect, source: `soft-city:${city.source}` });
      }
      shell.dataset.dynamicMapLabels = String(dynamicAnchorCount);
      shell.dataset.visibleMapLabels = String(visibleCount);
    };
    const schedule = (immediate = false) => {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
      if (frame !== null) return;
      const run = () => {
        frame = window.requestAnimationFrame(() => {
          frame = null;
          update();
        });
      };
      if (immediate) run();
      // Custom WASD/wheel/zoom loops call jumpTo() every frame, which emits
      // moveend. Debounce those bursts so expensive collision/dynamic-anchor
      // work runs after the camera settles instead of competing with the
      // shared camera rAF. Native flyTo/fitBounds already emits moveend only
      // when the camera settles.
      else timer = window.setTimeout(() => {
        timer = null;
        run();
      }, 48);
    };
    const scheduleSoon = () => schedule();
    schedule(true);
    map.on('moveend', scheduleSoon);
    map.on('zoomend', scheduleSoon);
    map.on('resize', scheduleSoon);
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      if (timer !== null) window.clearTimeout(timer);
      map.off('moveend', scheduleSoon);
      map.off('zoomend', scheduleSoon);
      map.off('resize', scheduleSoon);
    };
  }, [
    mapReady,
    attempt,
    allMapLabels,
    territoryCollection,
    territoryFeatureById,
    snapshotYear,
    mapLayers.labels,
    windowSignature,
    markerModel,
    mapViewEpoch,
    mapZoomValue,
    selectedEventId,
    selectedPlaceId,
    focusPulse,
  ]);

  // Auto-focus takes exclusive control of the camera only while flying and
  // flashing. Call map.stop() both when taking and releasing control: before a
  // new flight it clears inertia; on an early release it aborts a stale flight.
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    // scrollZoom/doubleClickZoom/boxZoom are permanently delegated to the
    // unified controller; only direct drag and touch gestures stay native.
    const handlers = [map.dragPan, map.touchZoomRotate];
    for (const handler of handlers) {
      if (interactionLocked) handler.disable();
      else handler.enable();
    }
    map.stop();
  }, [mapReady, interactionLocked]);

  useEffect(() => {
    if (!mapReady || !focusTarget) return;
    const map = mapRef.current;
    if (!map) return;
    fitModeRef.current = false;
    // The detail panel opens in the same commit as the focus target. Resize
    // synchronously so the camera animation targets the centre of the NEW map
    // viewport rather than the previous, wider stage.
    map.resize();
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const durationMs = focusTarget.durationMs ?? 900;
    shellRef.current?.setAttribute('data-last-focus-pan-ms', String(durationMs));
    shellRef.current?.setAttribute('data-last-focus-camera-kind', focusTarget.kind ?? 'ease');
    const options = {
      center: [focusTarget.lon, focusTarget.lat] as [number, number],
      zoom: Math.max(map.getZoom(), focusTarget.zoom ?? 5.4),
      essential: true,
    };
    if (focusTarget.kind === 'fit' && focusTarget.bounds) {
      map.fitBounds(focusTarget.bounds, {
        padding: focusTarget.padding ?? 100,
        maxZoom: focusTarget.maxZoom ?? 8.5,
        duration: reducedMotion ? 0 : durationMs,
        essential: true,
      });
      return;
    }
    if (reducedMotion) {
      map.jumpTo(options);
      return;
    }
    if (focusTarget.kind === 'fly') {
      map.flyTo({ ...options, duration: durationMs });
      return;
    }
    // easeTo interpolates the camera's LngLat target directly, so opening the
    // detail panel (and resizing the map) never leaves the target at the old
    // viewport's centre as a pixel-space flyTo path would.
    map.easeTo({ ...options, duration: durationMs });
  }, [mapReady, focusTarget]);

  useEffect(() => {
    if (!mapReady || cameraAbortNonce === 0) return;
    const map = mapRef.current;
    if (!map) return;
    // A pure search date jump must not leave a prior auto-focus/manual camera
    // flight running in the background. Stop the native animation and resync
    // the shared controller target so later WASD/wheel starts from this view.
    map.stop();
    cameraControllerRef.current?.syncFromMap();
  }, [mapReady, cameraAbortNonce]);

  const zoomIn = () => {
    if (interactionLocked) return;
    fitModeRef.current = false;
    cameraControllerRef.current?.zoomBy(CAMERA_ZOOM_STEP);
  };
  const zoomOut = () => {
    if (interactionLocked) return;
    fitModeRef.current = false;
    cameraControllerRef.current?.zoomBy(-CAMERA_ZOOM_STEP);
  };
  const resetView = () => {
    if (interactionLocked) return;
    const map = mapRef.current;
    if (!map) return;
    fitModeRef.current = true;
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = () =>
      map.fitBounds(HOME_BOUNDS, {
        padding: 40,
        duration: reducedMotion ? 0 : 850,
        essential: true,
      });
    if (cameraControllerRef.current) cameraControllerRef.current.runNativeAnimation(start);
    else start();
  };
  const focusRegionalView = (bounds: [[number, number], [number, number]]) => {
    if (interactionLocked) return;
    const map = mapRef.current;
    if (!map) return;
    fitModeRef.current = false;
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = () =>
      map.fitBounds(bounds, {
        padding: 40,
        duration: reducedMotion ? 0 : 650,
        essential: true,
      });
    if (cameraControllerRef.current) cameraControllerRef.current.runNativeAnimation(start);
    else start();
  };
  const retryMap = () => {
    safeLog('info', 'map', 'User requested a map reload');
    setAttempt((value) => value + 1);
  };

  const plaqueParts = formatYearMonthDay(displayStartDate);

  return (
    <div
      ref={shellRef}
      className={`map-shell ${lowZoom ? 'is-low-zoom' : 'is-high-zoom'} ${mapZoomValue < 3.25 ? 'is-overview' : 'is-regional'} ${mapZoomValue < 2.05 ? 'is-far-overview' : ''}`}
      data-testid="map-stage"
      data-focus-phase={focusPhase}
      data-map-interaction-locked={interactionLocked ? 'true' : 'false'}
      data-snapshot-year={snapshotYear}
      data-map-layer-territories={mapLayers.territories ? 'on' : 'off'}
      data-map-layer-labels={mapLayers.labels ? 'on' : 'off'}
      data-map-layer-modern-boundaries={mapLayers.modernBoundaries ? 'on' : 'off'}
    >
      <div ref={containerRef} className="map-canvas" data-testid="map-canvas" aria-label="英美历史离线交互地图" />
      <div className="map-vignette" aria-hidden="true" />

      <div className="epoch-plaque" aria-hidden="true">
        <div className="epoch-kicker">
          <span className="epoch-rule" />
          IN THE YEAR
        </div>
        <div className="epoch-year-row">
          <span className="epoch-year">{plaqueParts.year}</span>
          <span className="epoch-anno">公元</span>
        </div>
        <div className="epoch-meta">
          <span>{plaqueParts.monthDay}</span>
          <span className="epoch-meta-dot" />
          <span>{windowEvents.length} 个事件标记</span>
        </div>
      </div>

      <div className="map-controls" role="group" aria-label="地图视图控制">
        <button type="button" data-testid="map-zoom-in" aria-label="放大地图" title="放大" onClick={zoomIn} disabled={interactionLocked}>
          <Plus size={18} aria-hidden="true" />
        </button>
        <button type="button" data-testid="map-zoom-out" aria-label="缩小地图" title="缩小" onClick={zoomOut} disabled={interactionLocked}>
          <Minus size={18} aria-hidden="true" />
        </button>
        <span className="map-control-divider" aria-hidden="true" />
        <button type="button" data-testid="map-reset-view" aria-label="重置为英美及大西洋视图" title="重置视图" onClick={resetView} disabled={interactionLocked}>
          <Home size={17} aria-hidden="true" />
        </button>
      </div>
      <div className="map-region-switch" role="group" aria-label="地理视角切换">
        <button
          type="button"
          data-testid="map-view-uk"
          aria-label="切换到英国视角"
          title="英国视角"
          onClick={() => focusRegionalView(UK_BOUNDS)}
          disabled={interactionLocked}
        >
          英国
        </button>
        <button
          type="button"
          data-testid="map-view-us"
          aria-label="切换到美国视角"
          title="美国视角"
          onClick={() => focusRegionalView(US_BOUNDS)}
          disabled={interactionLocked}
        >
          美国
        </button>
        <button
          type="button"
          data-testid="map-view-atlantic"
          aria-label="切换到跨大西洋视角"
          title="跨大西洋视角"
          onClick={resetView}
          disabled={interactionLocked}
        >
          跨大西洋
        </button>
      </div>

      {seedCount > 0 ? (
        <div className="seed-corner-notice" data-testid="seed-notice" role="note">
          <AlertTriangle size={13} strokeWidth={2} aria-hidden="true" />
          <span>含演示数据，来源待核</span>
        </div>
      ) : (
        <div className="seed-corner-notice is-clean" data-testid="seed-notice" role="note">
          <span className="clean-dot" aria-hidden="true" />
          <span>全部来源已核验</span>
        </div>
      )}

      {mapLayers.territories && selectedTerritory && selectedTerritoryModel && (
        <aside className="territory-note" data-testid="territory-note" aria-label="历史疆域详情">
          <button
            type="button"
            className="territory-note-close"
            data-testid="territory-note-close"
            aria-label="关闭疆域详情"
            onClick={() => {
              setTerritorySourceOpen(false);
              setSelectedTerritoryId(null);
            }}
          >
            ×
          </button>
          <div className="territory-note-kicker" data-testid="territory-note-kicker">
            {selectedTerritoryModel.kicker}
          </div>
          <div className="territory-note-title">
            <span className="territory-note-title-zh" data-testid="territory-note-title-zh">
              {selectedTerritoryModel.titleZh}
            </span>
            <span className="territory-note-title-en" data-testid="territory-note-title-en">
              {selectedTerritoryModel.titleEn}
            </span>
          </div>
          <div className="territory-note-meta" data-testid="territory-note-meta">
            {selectedTerritoryModel.era} · {selectedTerritoryModel.typeZh}
          </div>
          <p className="territory-note-overview" data-testid="territory-note-overview">
            {selectedTerritoryModel.overviewZh}
          </p>
          {selectedTerritoryModel.sourceUrl && (
            <button
              type="button"
              className="territory-note-source"
              data-testid="territory-source-link"
              aria-expanded={territorySourceOpen}
              aria-controls="territory-source-panel"
              onClick={() => setTerritorySourceOpen((value) => !value)}
            >
              <span className="territory-source-label">了解更多</span>
              <span
                className={`territory-source-chevron ${territorySourceOpen ? 'is-open' : ''}`}
                aria-hidden="true"
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  focusable="false"
                  aria-hidden="true"
                >
                  <path
                    d="M3.5 6 8 10.5 12.5 6"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </button>
          )}
          {selectedTerritoryModel.sourceUrl && territorySourceOpen && (
            <section
              id="territory-source-panel"
              className="territory-source-panel"
              data-testid="territory-source-panel"
              role="dialog"
              aria-label="来源与示意说明"
            >
              <div className="territory-source-heading">来源与示意说明</div>
              <p>
                历史疆域为基于 Natural Earth 1:50m 海岸线与现代行政区轮廓的简化 GeoJSON 示意，非精确边界；source_status=seed，来源待核。
              </p>
              <p className="territory-source-note">离线来源线索</p>
              <code className="territory-source-url" data-testid="territory-source-url">
                {selectedTerritoryModel.sourceUrl}
              </code>
              <div className="territory-source-actions">
                <button
                  type="button"
                  className="territory-source-open"
                  data-testid="territory-source-open"
                  onClick={() => void onOpenSource(selectedTerritoryModel.sourceUrl!)}
                >
                  在浏览器打开来源
                </button>
                <button
                  type="button"
                  className="territory-source-close"
                  data-testid="territory-source-close"
                  onClick={() => setTerritorySourceOpen(false)}
                >
                  收起
                </button>
              </div>
            </section>
          )}
        </aside>
      )}

      {!mapReady && !mapError && (
        <div className="map-loading" data-testid="map-loading" role="status">
          <span className="map-spinner" aria-hidden="true" />
          <span>正在展开离线地图…</span>
        </div>
      )}

      {mapError && (
        <div className="map-error" data-testid="map-error" role="alert">
          <div className="map-error-card">
            <div className="map-error-icon">
              <AlertTriangle size={24} strokeWidth={1.6} aria-hidden="true" />
            </div>
            <div>
              <h3>地图渲染遇到问题</h3>
              <p>史料与事件流仍可使用。你可以重试加载本地地图图层；若问题持续，请查看日志。</p>
              <code>{mapError}</code>
            </div>
            <button type="button" className="paper-action-button" data-testid="map-retry" onClick={retryMap}>
              <RotateCcw size={15} aria-hidden="true" />
              重新加载地图
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
