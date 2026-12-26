export interface MapLayerState {
  territories: boolean;
  labels: boolean;
  modernBoundaries: boolean;
}

export type MapLayerKey = keyof MapLayerState;

export const MAP_LAYER_KEYS: MapLayerKey[] = ['territories', 'labels', 'modernBoundaries'];

export const DEFAULT_MAP_LAYERS: MapLayerState = {
  territories: true,
  labels: true,
  modernBoundaries: false,
};

export const MAP_LAYER_STORAGE_KEY = 'uk-us-history-atlas.map-layers.v1';

export function normalizeMapLayerState(value: unknown): MapLayerState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return DEFAULT_MAP_LAYERS;
  const record = value as Record<string, unknown>;
  const state = { ...DEFAULT_MAP_LAYERS };
  for (const key of MAP_LAYER_KEYS) {
    if (typeof record[key] === 'boolean') state[key] = record[key] as boolean;
  }
  return state;
}

export function parseMapLayerState(raw: string | null): MapLayerState {
  if (!raw) return DEFAULT_MAP_LAYERS;
  try {
    return normalizeMapLayerState(JSON.parse(raw));
  } catch {
    return DEFAULT_MAP_LAYERS;
  }
}

export function loadMapLayerState(storage?: Pick<Storage, 'getItem'> | null): MapLayerState {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    return parseMapLayerState(target?.getItem(MAP_LAYER_STORAGE_KEY) ?? null);
  } catch {
    return DEFAULT_MAP_LAYERS;
  }
}

export function saveMapLayerState(
  state: MapLayerState,
  storage?: Pick<Storage, 'setItem'> | null,
): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    target?.setItem(MAP_LAYER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode/quota failures must never break the atlas.
  }
}

export function toggleMapLayer(state: MapLayerState, key: MapLayerKey): MapLayerState {
  return { ...state, [key]: !state[key] };
}
