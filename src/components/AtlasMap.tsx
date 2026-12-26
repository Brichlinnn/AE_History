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

interface AtlasMapProps {
  data: AtlasData;
  windowEvents: HistoryEvent[];
  selectedEventId: string | null;
  selectedPlaceId: string | null;
  focusTarget: MapFocusTarget | null;
  focusPulse: MapFocusPulse | null;
  focusPhase: AutoFocusPhase;
  seedCount: number;
  displayStartDate: string;
  onSelectEvent: (event: HistoryEvent) => void;
  onSelectPlace: (place: Place) => void;
}

interface EventMarkerEntry {
  marker: Marker;
  element: HTMLButtonElement;
}

const HOME_CENTER: [number, number] = [-52, 44];
const HOME_ZOOM = 2.55;
const HOME_BOUNDS: [[number, number], [number, number]] = [
  [-129, 24],
  [4.5, 60],
];
const UK_BOUNDS: [[number, number], [number, number]] = [
  [-11.5, 49.6],
  [2.7, 61.0],
];
const US_BOUNDS: [[number, number], [number, number]] = [
  [-125.5, 24.0],
  [-66.5, 49.5],
];
const LOW_ZOOM_THRESHOLD = 4.5;
const PRIORITY_PLACE_IDS = new Set([
  'london',
  'edinburgh',
  'boston',
  'new-york',
  'washington-dc',
  'chicago',
  'los-angeles',
  'san-francisco',
]);
const LABEL_POSITIONS: Record<string, 'top' | 'bottom' | 'left' | 'right'> = {
  london: 'left',
  edinburgh: 'top',
  manchester: 'top',
  liverpool: 'left',
  bristol: 'bottom',
  oxford: 'left',
  cambridge: 'right',
  boston: 'top',
  'new-york': 'right',
  philadelphia: 'left',
  'washington-dc': 'bottom',
  chicago: 'top',
  'los-angeles': 'top',
  'san-francisco': 'left',
  jamestown: 'bottom',
  gettysburg: 'left',
};
const GEO_LABELS: Array<{
  id: string;
  text: string;
  lngLat: [number, number];
  kind: 'country' | 'ocean';
}> = [
  { id: 'united-states', text: 'UNITED STATES', lngLat: [-100, 39.5], kind: 'country' },
  { id: 'canada', text: 'CANADA', lngLat: [-103, 56.5], kind: 'country' },
  { id: 'united-kingdom', text: 'UNITED KINGDOM', lngLat: [-19, 52.0], kind: 'country' },
  { id: 'atlantic', text: 'NORTH ATLANTIC OCEAN', lngLat: [-38, 34.5], kind: 'ocean' },
];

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

function buildOfflineStyle(data: AtlasData): StyleSpecification {
  const style = {
    version: 8,
    name: 'AngloAmericanHistoryAtlas · Offline Parchment',
    sources: {
      countries: { type: 'geojson', data: data.countries },
      territories: { type: 'geojson', data: data.territories },
      graticule: { type: 'geojson', data: buildGraticule() },
    },
    layers: [
      {
        id: 'ocean',
        type: 'background',
        paint: { 'background-color': '#0a2333' },
      },
      {
        id: 'graticule',
        type: 'line',
        source: 'graticule',
        paint: {
          'line-color': '#d8c8a6',
          'line-opacity': 0.12,
          'line-width': 0.6,
          'line-dasharray': [1.2, 5],
        },
      },
      {
        id: 'territories-fill',
        type: 'fill',
        source: 'territories',
        paint: { 'fill-color': '#c89558', 'fill-opacity': 0.1 },
      },
      {
        id: 'territories-outline',
        type: 'line',
        source: 'territories',
        paint: { 'line-color': '#e7b574', 'line-opacity': 0.45, 'line-width': 0.8 },
      },
      {
        id: 'countries-fill',
        type: 'fill',
        source: 'countries',
        paint: {
          'fill-color': [
            'case',
            ['in', ['get', 'ADM0_A3'], ['literal', ['USA', 'GBR']]],
            '#e7d3ad',
            ['in', ['get', 'ADM0_A3'], ['literal', ['CAN', 'IRL', 'FRA', 'ESP', 'PRT', 'BEL', 'NLD', 'DEU', 'NOR', 'ISL', 'GRL']]],
            '#5f7c84',
            '#465f69',
          ],
          'fill-opacity': [
            'case',
            ['in', ['get', 'ADM0_A3'], ['literal', ['USA', 'GBR']]],
            0.98,
            0.86,
          ],
        },
      },
      {
        id: 'country-glow',
        type: 'line',
        source: 'countries',
        filter: ['in', ['get', 'ADM0_A3'], ['literal', ['USA', 'GBR']]],
        paint: {
          'line-color': '#f3d192',
          'line-width': 6,
          'line-blur': 5,
          'line-opacity': 0.24,
        },
      },
      {
        id: 'country-outline',
        type: 'line',
        source: 'countries',
        paint: {
          'line-color': '#163846',
          'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.75, 6, 1.35],
          'line-opacity': 0.9,
        },
      },
      {
        id: 'focus-outline',
        type: 'line',
        source: 'countries',
        filter: ['in', ['get', 'ADM0_A3'], ['literal', ['USA', 'GBR']]],
        paint: {
          'line-color': '#fbf0d6',
          'line-width': ['interpolate', ['linear'], ['zoom'], 2, 1.35, 6, 2],
          'line-opacity': 0.95,
        },
      },
    ],
  };
  return style as unknown as StyleSpecification;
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
    selectedEventId,
    selectedPlaceId,
    focusTarget,
    focusPulse,
    focusPhase,
    seedCount,
    displayStartDate,
    onSelectEvent,
    onSelectPlace,
  } = props;
  const interactionLocked = focusPhase === 'flying' || focusPhase === 'flashing';

  const shellRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const eventMarkersRef = useRef<globalThis.Map<string, EventMarkerEntry>>(new globalThis.Map());
  const placeMarkersRef = useRef<Marker[]>([]);
  const placeElementsRef = useRef<globalThis.Map<string, HTMLButtonElement>>(new globalThis.Map());
  const geoLabelMarkersRef = useRef<Marker[]>([]);
  const fitModeRef = useRef(true);
  const onSelectEventRef = useRef(onSelectEvent);
  const onSelectPlaceRef = useRef(onSelectPlace);
  const [mapReady, setMapReady] = useState(false);
  const [lowZoom, setLowZoom] = useState(true);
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
  const markerModel = useMemo(
    () => buildWindowMarkerModel(windowEvents, data.places),
    [windowEvents, data.places],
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
  const windowSignature = windowEvents.map((event) => event.id).join('|');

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
      const center = map.getCenter();
      shellRef.current?.setAttribute(
        'data-map-center',
        `${center.lng.toFixed(4)},${center.lat.toFixed(4)}`,
      );
      shellRef.current?.setAttribute('data-map-zoom', map.getZoom().toFixed(3));
    };
    map.on('moveend', publishView);
    map.on('load', () => {
      if (cancelled) return;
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
      }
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
      for (const marker of geoLabelMarkersRef.current) {
        try {
          marker.remove();
        } catch {
          // The map itself is about to be disposed.
        }
      }
      geoLabelMarkersRef.current = [];
      try {
        map.remove();
      } catch {
        // Ignore disposal errors during window teardown.
      }
      if (mapRef.current === map) mapRef.current = null;
    };
  }, [data, attempt]);

  // Permanent geo labels rendered as DOM markers, avoiding any glyph/tile download.
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    const markers: Marker[] = [];
    for (const label of GEO_LABELS) {
      const element = document.createElement('div');
      element.className = `geo-label geo-label-${label.kind}`;
      element.dataset.geoLabel = label.id;
      element.textContent = label.text;
      element.setAttribute('aria-hidden', 'true');
      const marker = new maplibregl.Marker({ element, anchor: 'center' })
        .setLngLat(label.lngLat)
        .addTo(map);
      markers.push(marker);
    }
    geoLabelMarkersRef.current = markers;
    return () => {
      for (const marker of markers) {
        try {
          marker.remove();
        } catch {
          // Map already disposed.
        }
      }
      if (geoLabelMarkersRef.current === markers) geoLabelMarkersRef.current = [];
    };
  }, [mapReady, attempt]);

  // Key places remain on the map permanently; active styling reflects the current window.
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    const markers: Marker[] = [];
    const elements = new globalThis.Map<string, HTMLButtonElement>();

    for (const place of keyPlaces) {
      const coordinates = toLngLat(place.lat, place.lon);
      if (!coordinates) continue; // Invalid coordinates are warned by the marker-model effect.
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
      const hasWindowEvent = eventCount > 0;
      if (hasWindowEvent) element.classList.add('is-active');
      if (selectedKeyPlaceId === place.id) element.classList.add('is-selected');
      element.setAttribute(
        'aria-label',
        `${place.name_zh}（${place.name_en}）${hasWindowEvent ? `，当前窗口有 ${eventCount} 个事件` : ''}，查看该地点全部事件`,
      );
      const dot = document.createElement('span');
      dot.className = 'key-place-dot';
      dot.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.className = 'key-place-label';
      label.textContent = place.id === 'washington-dc' ? '华盛顿' : place.name_zh;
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
  }, [mapReady, keyPlaces, markerModel, selectedKeyPlaceId, attempt]);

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

  // Auto-focus takes exclusive control of the camera only while flying and
  // flashing. Call map.stop() both when taking and releasing control: before a
  // new flight it clears inertia; on an early release it aborts a stale flight.
  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    const handlers = [map.dragPan, map.scrollZoom, map.boxZoom, map.doubleClickZoom, map.touchZoomRotate];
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

  const zoomIn = () => {
    if (interactionLocked) return;
    fitModeRef.current = false;
    mapRef.current?.zoomIn({ duration: 260 });
  };
  const zoomOut = () => {
    if (interactionLocked) return;
    fitModeRef.current = false;
    mapRef.current?.zoomOut({ duration: 260 });
  };
  const resetView = () => {
    if (interactionLocked) return;
    const map = mapRef.current;
    if (!map) return;
    fitModeRef.current = true;
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.fitBounds(HOME_BOUNDS, {
      padding: 40,
      duration: reducedMotion ? 0 : 850,
      essential: true,
    });
  };
  const focusRegionalView = (bounds: [[number, number], [number, number]]) => {
    if (interactionLocked) return;
    const map = mapRef.current;
    if (!map) return;
    fitModeRef.current = false;
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.fitBounds(bounds, {
      padding: 40,
      duration: reducedMotion ? 0 : 650,
      essential: true,
    });
  };
  const retryMap = () => {
    safeLog('info', 'map', 'User requested a map reload');
    setAttempt((value) => value + 1);
  };

  const plaqueParts = formatYearMonthDay(displayStartDate);

  return (
    <div
      ref={shellRef}
      className={`map-shell ${lowZoom ? 'is-low-zoom' : 'is-high-zoom'}`}
      data-testid="map-stage"
      data-focus-phase={focusPhase}
      data-map-interaction-locked={interactionLocked ? 'true' : 'false'}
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
