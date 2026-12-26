import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MAP_LAYERS,
  MAP_LAYER_STORAGE_KEY,
  loadMapLayerState,
  normalizeMapLayerState,
  parseMapLayerState,
  saveMapLayerState,
  toggleMapLayer,
} from '../../src/lib/mapLayerPreferences';

describe('persisted map layer preferences', () => {
  it('defaults to historical territories/labels on and the modern reference off', () => {
    expect(DEFAULT_MAP_LAYERS).toEqual({ territories: true, labels: true, modernBoundaries: false });
    expect(parseMapLayerState(null)).toEqual(DEFAULT_MAP_LAYERS);
    expect(normalizeMapLayerState(null)).toEqual(DEFAULT_MAP_LAYERS);
  });

  it('toggles one layer without mutating the other choices', () => {
    const toggled = toggleMapLayer(DEFAULT_MAP_LAYERS, 'labels');
    expect(toggled).toEqual({ territories: true, labels: false, modernBoundaries: false });
    expect(DEFAULT_MAP_LAYERS.labels).toBe(true);
    expect(toggleMapLayer(toggleMapLayer(toggled, 'territories'), 'modernBoundaries')).toEqual({
      territories: false,
      labels: false,
      modernBoundaries: true,
    });
  });

  it('accepts partial/legacy saved JSON and ignores invalid values or corrupt JSON', () => {
    expect(parseMapLayerState('{"labels":false}')).toEqual({
      territories: true,
      labels: false,
      modernBoundaries: false,
    });
    expect(parseMapLayerState('{"territories":"no","modernBoundaries":false}')).toEqual({
      territories: true,
      labels: true,
      modernBoundaries: false,
    });
    expect(parseMapLayerState('not json')).toEqual(DEFAULT_MAP_LAYERS);
    expect(normalizeMapLayerState([true, false])).toEqual(DEFAULT_MAP_LAYERS);
  });

  it('round-trips through a storage adapter and never throws on storage failures', () => {
    const stored = new Map<string, string>();
    const storage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
    };
    const state = { territories: false, labels: true, modernBoundaries: false };
    saveMapLayerState(state, storage);
    expect(stored.get(MAP_LAYER_STORAGE_KEY)).toBe(JSON.stringify(state));
    expect(loadMapLayerState(storage)).toEqual(state);
    expect(
      loadMapLayerState({
        getItem: () => {
          throw new Error('access denied');
        },
      }),
    ).toEqual(DEFAULT_MAP_LAYERS);
    expect(() =>
      saveMapLayerState(state, {
        setItem: () => {
          throw new Error('quota');
        },
      }),
    ).not.toThrow();
  });
});
