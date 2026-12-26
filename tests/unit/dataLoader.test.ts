import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadBundledAtlasData } from '../../src/lib/data';

const root = path.resolve(__dirname, '..', '..');
const files = ['events.json', 'places.json', 'key_places.json', 'countries.geojson', 'territories.geojson'];

function realData(): Record<string, unknown> {
  return Object.fromEntries(files.map((fileName) => [fileName, JSON.parse(fs.readFileSync(path.join(root, 'data', fileName), 'utf8'))]));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('preload-only bundled data loader', () => {
  it('reads all five files through window.historyAtlas.readData and returns the atlas', async () => {
    const data = realData();
    const readData = vi.fn(async (fileName: string) => {
      if (!(fileName in data)) throw new Error(`unexpected file: ${fileName}`);
      return data[fileName];
    });
    vi.stubGlobal('window', { historyAtlas: { readData } });
    const atlas = await loadBundledAtlasData();
    expect(readData).toHaveBeenCalledTimes(5);
    expect(readData.mock.calls.map((call) => call[0])).toEqual(files);
    expect(atlas.events).toHaveLength(390);
    expect(atlas.places).toHaveLength(149);
    expect(atlas.keyPlaces).toHaveLength(16);
    expect(atlas.countries.type).toBe('FeatureCollection');
    expect(atlas.territories.type).toBe('FeatureCollection');
  });

  it('surfaces IPC/read failures from the preload bridge', async () => {
    vi.stubGlobal('window', {
      historyAtlas: { readData: vi.fn(async () => Promise.reject(new Error('E2E simulated data read failure'))) },
    });
    await expect(loadBundledAtlasData()).rejects.toThrow('E2E simulated data read failure');
  });

  it('rejects malformed JSON structures', async () => {
    const data = realData();
    data['events.json'] = [{ id: 'only-an-id' }];
    vi.stubGlobal('window', { historyAtlas: { readData: vi.fn(async (fileName: string) => data[fileName]) } });
    await expect(loadBundledAtlasData()).rejects.toThrow(/events\.json/);

    const data2 = realData();
    data2['countries.geojson'] = { type: 'Polygon' };
    vi.stubGlobal('window', { historyAtlas: { readData: vi.fn(async (fileName: string) => data2[fileName]) } });
    await expect(loadBundledAtlasData()).rejects.toThrow(/countries\.geojson/);
  });

  it('fails clearly when the preload bridge is missing', async () => {
    vi.stubGlobal('window', {});
    await expect(loadBundledAtlasData()).rejects.toThrow(/预加载数据桥/);
  });

  it('accepts legacy events that omit optional governance metadata', async () => {
    const data = realData();
    const optionalFields = [
      'date_precision',
      'subcategory',
      'context_zh',
      'significance_zh',
      'key_people',
      'tags',
      'related_event_ids',
      'source_publisher',
      'verified_at',
    ];
    data['events.json'] = (data['events.json'] as Array<Record<string, unknown>>).map((event) => {
      const legacy = { ...event };
      for (const field of optionalFields) delete legacy[field];
      return legacy;
    });
    vi.stubGlobal('window', { historyAtlas: { readData: vi.fn(async (fileName: string) => data[fileName]) } });
    const atlas = await loadBundledAtlasData();
    expect(atlas.events).toHaveLength(390);
    expect(atlas.events[0]).not.toHaveProperty('date_precision');
  });

  it('accepts legacy places that omit optional era metadata while loading the new fields when present', async () => {
    const data = realData();
    const places = data['places.json'] as Array<Record<string, unknown>>;
    for (const place of places) {
      delete place.founded_year;
      delete place.active_from;
      delete place.active_to;
      delete place.historical_names;
    }
    vi.stubGlobal('window', { historyAtlas: { readData: vi.fn(async (fileName: string) => data[fileName]) } });
    const legacyAtlas = await loadBundledAtlasData();
    expect(legacyAtlas.places).toHaveLength(149);
    expect(legacyAtlas.places[0]).not.toHaveProperty('founded_year');

    const current = realData();
    vi.stubGlobal('window', { historyAtlas: { readData: vi.fn(async (fileName: string) => current[fileName]) } });
    const currentAtlas = await loadBundledAtlasData();
    expect(currentAtlas.places.find((place) => place.id === 'new-york')?.historical_names).toEqual([
      { name_zh: '新阿姆斯特丹', name_en: 'New Amsterdam', from_year: 1624, to_year: 1664 },
    ]);
  });

  it('rejects malformed optional governance metadata', async () => {
    const data = realData();
    const events = data['events.json'] as Array<Record<string, unknown>>;
    events[0].date_precision = 'century';
    vi.stubGlobal('window', { historyAtlas: { readData: vi.fn(async (fileName: string) => data[fileName]) } });
    await expect(loadBundledAtlasData()).rejects.toThrow(/events\.json/);

    const data2 = realData();
    const events2 = data2['events.json'] as Array<Record<string, unknown>>;
    events2[0].related_event_ids = 'not-an-array';
    vi.stubGlobal('window', { historyAtlas: { readData: vi.fn(async (fileName: string) => data2[fileName]) } });
    await expect(loadBundledAtlasData()).rejects.toThrow(/events\.json/);
  });

  it('rejects malformed optional place era metadata', async () => {
    const data = realData();
    const places = data['places.json'] as Array<Record<string, unknown>>;
    places[0].historical_names = 'New Amsterdam';
    vi.stubGlobal('window', { historyAtlas: { readData: vi.fn(async (fileName: string) => data[fileName]) } });
    await expect(loadBundledAtlasData()).rejects.toThrow(/places\.json/);
  });
});
