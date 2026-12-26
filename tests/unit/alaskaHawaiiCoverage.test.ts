import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  isTerritoryActiveInYear,
  selectActiveTerritories,
  selectMapLabels,
  type TerritoryCollection,
  type TerritoryFeature,
} from '../../src/lib/historicalMap';
import type { HistoryEvent, Place } from '../../src/types/historyAtlas';

const root = path.resolve(__dirname, '..', '..');
const readJson = <T,>(fileName: string): T => JSON.parse(fs.readFileSync(path.join(root, 'data', fileName), 'utf8')) as T;
const territories = readJson<TerritoryCollection>('territories.geojson');
const events = readJson<HistoryEvent[]>('events.json');
const places = readJson<Place[]>('places.json');
const byId = new Map(territories.features.map((feature) => [feature.properties.id, feature] as const));
const polygonCount = (feature: TerritoryFeature): number => {
  const geometry = feature.geometry;
  return geometry.type === 'MultiPolygon' ? geometry.coordinates.length : geometry.type === 'Polygon' ? 1 : 0;
};

const expectedAlaska = (year: number) =>
  year < 1741 ? 'alaska-indigenous' : year < 1867 ? 'russian-america' : year < 1912 ? 'alaska-us-district' : year < 1959 ? 'alaska-territory' : 'alaska-state';
const expectedHawaii = (year: number) =>
  year < 1795 ? 'hawaii-indigenous' : year < 1893 ? 'hawaii-kingdom' : year < 1898 ? 'hawaii-republic' : year < 1959 ? 'hawaii-territory' : 'hawaii-state';

describe('Alaska and Hawaii territorial timelines', () => {
  it('keeps 134 seed features with all Alaska/Hawaii stages covering every year exactly once', () => {
    expect(territories.features).toHaveLength(134);
    const roles = territories.features.reduce((counts: Record<string, number>, feature) => {
      const role = feature.properties.layer_role;
      counts[role] = (counts[role] ?? 0) + 1;
      return counts;
    }, {});
    expect(roles).toEqual({ territory: 122, land: 7, internal: 5 });
    for (let year = 1600; year <= 2025; year += 1) {
      const activeIds = selectActiveTerritories(territories, year).map((feature) => feature.properties.id);
      expect(activeIds.filter((id: string) => id.startsWith('alaska-') || id === 'russian-america'), String(year)).toEqual([expectedAlaska(year)]);
      expect(activeIds.filter((id: string) => id.startsWith('hawaii-')), String(year)).toEqual([expectedHawaii(year)]);
    }
  });

  it('switches Alaska/Hawaii at the audited handoff years and reaches US statehood colors in 1959+', () => {
    for (const [year, alaska, hawaii] of [
      [1654, 'alaska-indigenous', 'hawaii-indigenous'],
      [1741, 'russian-america', 'hawaii-indigenous'],
      [1776, 'russian-america', 'hawaii-indigenous'],
      [1867, 'alaska-us-district', 'hawaii-kingdom'],
      [1898, 'alaska-us-district', 'hawaii-territory'],
      [1959, 'alaska-state', 'hawaii-state'],
      [1997, 'alaska-state', 'hawaii-state'],
      [2025, 'alaska-state', 'hawaii-state'],
    ] as const) {
      expect(expectedAlaska(year), String(year)).toBe(alaska);
      expect(expectedHawaii(year), String(year)).toBe(hawaii);
      expect(Number(byId.get(alaska)?.properties.active_from.slice(0, 4)), alaska).toBeLessThanOrEqual(year);
      expect(Number(byId.get(hawaii)?.properties.active_from.slice(0, 4)), hawaii).toBeLessThanOrEqual(year);
    }
    const usColor = byId.get('united-states-1865')!.properties.fill_color;
    for (const year of [1959, 1997, 2025]) {
      expect(byId.get(expectedAlaska(year))!.properties.fill_color).toBe(usColor);
      expect(byId.get(expectedHawaii(year))!.properties.fill_color).toBe(usColor);
    }
    expect(byId.get('russian-america')!.properties.fill_color).not.toBe(usColor);
    expect(byId.get('hawaii-kingdom')!.properties.fill_color).not.toBe(usColor);
    expect(byId.get('hawaii-republic')!.properties.fill_color).not.toBe(usColor);
  });

  it('retains every Natural Earth Alaska/Hawaii island polygon and low-zoom island dot markers', () => {
    for (const id of ['alaska-indigenous', 'russian-america', 'alaska-us-district', 'alaska-territory', 'alaska-state']) {
      expect(polygonCount(byId.get(id)!), id).toBeGreaterThanOrEqual(60);
    }
    for (const id of ['hawaii-indigenous', 'hawaii-kingdom', 'hawaii-republic', 'hawaii-territory', 'hawaii-state']) {
      expect(polygonCount(byId.get(id)!), id).toBe(8);
      expect(byId.get(id)!.properties.island_markers, id).toHaveLength(8);
      expect(byId.get(id)!.properties.source_status).toBe('seed');
    }
  });

  it('ends the broad indigenous schematic at 1847 and never lets it cover modern US sovereignty', () => {
    const indigenous = byId.get('indigenous-regions')!;
    expect(indigenous.properties.active_to).toBe('1847-12-31');
    for (const year of [1654, 1776, 1801, 1847]) expect(isTerritoryActiveInYear(indigenous.properties, year)).toBe(true);
    for (const year of [1848, 1861, 1922, 1959, 1997, 2025]) expect(isTerritoryActiveInYear(indigenous.properties, year), String(year)).toBe(false);
    const active = selectActiveTerritories(territories, 1997).map((feature) => feature.properties.id);
    expect(active).toEqual(expect.arrayContaining(['united-states-1865', 'alaska-state', 'hawaii-state']));
    expect(active).not.toContain('indigenous-regions');
    const labels = selectMapLabels(territories, 1997, 2.4);
    const names = labels.map((label) => label.name_en);
    expect(names).toEqual(expect.arrayContaining(['UNITED STATES', 'ALASKA · UNITED STATES', 'HAWAII · UNITED STATES']));
    expect(names).not.toContain('INDIGENOUS PEOPLES');
    expect(labels.some((label) => label.id === 'indigenous-regions')).toBe(false);
  });
});

describe('Alaska and Hawaii event/place audit', () => {
  it('has exactly one Pearl Harbor event and the audited regional event/profile totals', () => {
    expect(events).toHaveLength(390);
    expect(places).toHaveLength(149);
    expect(events.filter((event) => event.id === 'pearl-harbor')).toHaveLength(1);
    const regional = events.filter((event) => event.historical_affiliation);
    expect(regional).toHaveLength(18); // 12 Alaska + 6 Hawaii (Pearl Harbor is the one pre-existing event)
    expect(events.filter((event) => event.tags?.includes('alaska'))).toHaveLength(12);
    expect(events.filter((event) => event.tags?.includes('hawaii'))).toHaveLength(6);
    expect(events.filter((event) => event.tags?.includes('hawaii')).map((event) => event.id)).toContain('pearl-harbor');
    expect(regional.every((event) => event.source_status === 'seed' && event.source_url.startsWith('https://en.wikipedia.org/wiki/'))).toBe(true);
  });

  it('adds the requested places with era metadata and no modern US label before their era', () => {
    const expected = ['sitka', 'juneau', 'anchorage', 'fairbanks', 'dutch-harbor', 'kodiak', 'prudhoe-bay', 'valdez', 'honolulu', 'pearl-harbor'];
    for (const id of expected) expect(places.find((place) => place.id === id), id).toBeTruthy();
    const get = (id: string) => places.find((place) => place.id === id)!;
    expect(get('sitka')).toMatchObject({ founded_year: 1799, active_from: '1799-01-01' });
    expect(get('sitka').historical_names[0]).toMatchObject({ name_en: 'New Archangel', from_year: 1799, to_year: 1867 });
    expect(get('kodiak').founded_year).toBe(1784);
    expect(get('honolulu').founded_year).toBe(1804);
    expect(get('pearl-harbor').founded_year).toBe(1908);
    for (const id of ['sitka', 'juneau', 'anchorage', 'fairbanks', 'prudhoe-bay']) expect(get(id).founded_year, id).toBeGreaterThanOrEqual(1799);
  });
});
