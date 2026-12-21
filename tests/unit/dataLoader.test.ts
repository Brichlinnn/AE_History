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
    expect(atlas.events).toHaveLength(343);
    expect(atlas.places).toHaveLength(129);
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
});
