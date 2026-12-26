import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BASE_MAP_LABELS,
  getAllMapLabels,
  getHistoricalPlaceDisplayName,
  getSnapshotYear,
  isPlaceVisibleInYear,
  selectActiveTerritories,
  selectMapLabels,
} from '../../src/lib/historicalMap';
import type { TerritoryCollection } from '../../src/lib/historicalMap';
import type { Place } from '../../src/types/historyAtlas';

const root = path.resolve(__dirname, '..', '..');
function readJson<T>(fileName: string): T {
  return JSON.parse(fs.readFileSync(path.join(root, 'data', fileName), 'utf8')) as T;
}

const territories = readJson<TerritoryCollection>('territories.geojson');
const places = readJson<Place[]>('places.json');
const placeById = new Map(places.map((place) => [place.id, place]));
const idsFor = (year: number, zoom?: number): string[] =>
  selectActiveTerritories(territories, year, zoom).map((feature) => feature.properties.id);

describe('historical territory year snapshots', () => {
  it('keeps the 1600–1648 early colonial / Stuart repertoire distinct', () => {
    expect(territories.features).toHaveLength(134);
    expect(territories.features.every((feature) => feature.properties.source_status === 'seed')).toBe(true);
    const ids = idsFor(1654);
    for (const expected of [
      'england-commonwealth',
      'scotland-1600',
      'ireland-1600',
      'new-france',
      'new-netherland',
      'british-colonies-1607',
      'new-spain',
      'spanish-florida-early',
      'indigenous-regions',
    ]) {
      expect(ids, expected).toContain(expected);
    }
    for (const forbidden of [
      'great-britain-1707',
      'united-kingdom-1801',
      'united-kingdom-1922',
      'united-states-1776',
      'canada-dominion',
      'british-north-america',
    ]) {
      expect(ids, forbidden).not.toContain(forbidden);
    }
    expect(idsFor(1600)).toContain('england-1600');
    expect(idsFor(1654)).not.toContain('england-1600');
    expect(idsFor(1654)).not.toContain('england-restoration');
    expect(idsFor(1700)).toContain('england-restoration');
  });

  it('switches through 1776, 1801, 1861, 1922, 1991 and 2025 era polities', () => {
    expect(idsFor(1776)).toEqual(expect.arrayContaining(['great-britain-1707', 'united-states-1776', 'british-north-america', 'british-florida']));
    expect(idsFor(1776)).not.toContain('new-france');
    expect(idsFor(1776)).not.toContain('new-netherland');
    expect(idsFor(1776)).not.toContain('canada-dominion');
    expect(idsFor(1801)).toEqual(expect.arrayContaining(['united-kingdom-1801', 'united-states-1783', 'batavian-republic']));
    expect(idsFor(1801)).not.toContain('great-britain-1707');
    expect(idsFor(1861)).toEqual(expect.arrayContaining(['union-states', 'confederate-states', 'british-north-america', 'united-kingdom-1801']));
    expect(idsFor(1861)).not.toContain('united-states-1848');
    expect(idsFor(1861)).not.toContain('canada-dominion');
    expect(idsFor(1922)).toEqual(expect.arrayContaining(['united-kingdom-1922', 'irish-free-state', 'canada-dominion', 'soviet-union']));
    expect(idsFor(1922)).not.toContain('united-kingdom-1801');
    expect(idsFor(1991)).toEqual(expect.arrayContaining(['united-kingdom-1922', 'ireland-1937', 'canada-1982', 'russia-1991', 'germany-1991']));
    expect(idsFor(1991)).not.toContain('soviet-union');
    expect(idsFor(1991)).not.toContain('west-germany');
    expect(idsFor(2025)).toEqual(expect.arrayContaining(['united-states-1865', 'canada-1982', 'united-kingdom-1922', 'russia-1991']));
    expect(idsFor(1945)).toContain('british-india');
    expect(idsFor(1991)).toEqual(expect.arrayContaining(['india-1947', 'pakistan-1947']));
    expect(idsFor(1991)).not.toContain('british-india');
  });

  it('covers every calendar year 1600–2025 with at least one schematic territory', () => {
    for (let year = 1600; year <= 2025; year += 1) {
      expect(idsFor(year).length, String(year)).toBeGreaterThan(0);
    }
    expect(getSnapshotYear('2025-12-31')).toBe(2025);
  });

  it('never drops an active polity polygon by zoom; overview keeps all surrounding powers', () => {
    const overview = idsFor(1654, 1.29);
    const regional = idsFor(1654, 4);
    const city = idsFor(1654, 10);
    expect(overview).toEqual(regional);
    expect(overview).toEqual(city);
    expect(overview).toEqual(
      expect.arrayContaining([
        'england-commonwealth',
        'scotland-1600',
        'ireland-1600',
        'france-1600',
        'spain-1600',
        'portugal-1600',
        'dutch-republic',
        'sweden-1600',
        'denmark-norway',
        'habsburg-monarchy',
        'ottoman-empire',
        'poland-lithuania',
        'new-france',
        'new-netherland',
        'british-colonies-1607',
      ]),
    );
  });

  it('keeps 1845 continuous and exposes internal UK regions without replacing the UK polygon', () => {
    const ids1845 = idsFor(1845);
    expect(ids1845).toEqual(
      expect.arrayContaining([
        'united-kingdom-1801',
        'united-states-1819',
        'british-north-america',
        'france-1600',
        'spain-1600',
        'netherlands-1831',
        'prussia-1701',
        'austrian-empire',
      ]),
    );
    expect(ids1845).toEqual(
      expect.arrayContaining(['england-in-union', 'scotland-in-union', 'wales-in-union', 'ireland-in-uk']),
    );
    expect(ids1845).not.toContain('northern-ireland-in-uk');
    expect(idsFor(1922)).toContain('northern-ireland-in-uk');
    expect(idsFor(1922)).not.toContain('ireland-in-uk');
    for (const id of ['england-in-union', 'scotland-in-union', 'wales-in-union', 'ireland-in-uk', 'northern-ireland-in-uk']) {
      const feature = territories.features.find((candidate) => candidate.properties.id === id)!;
      expect(feature.properties.layer_role).toBe('internal');
      expect(feature.properties.fill_opacity).toBe(0);
      expect(feature.properties.stroke_opacity).toBeGreaterThan(0);
      expect(feature.properties.label_importance).toBeGreaterThan(3);
    }
  });

  it('has no gaps across 1600-2025 and the polygons remain active at city zoom', () => {
    for (let year = 1600; year <= 2025; year += 1) {
      expect(idsFor(year), String(year)).not.toHaveLength(0);
      expect(idsFor(year, 10), `${year}@zoom10`).toEqual(idsFor(year));
    }
  });

  it('keeps dense Natural Earth 50m coastlines instead of coarse hand-drawn blocks', () => {
    const vertexCount = (id: string): number => {
      const feature = territories.features.find((candidate) => candidate.properties.id === id);
      expect(feature, id).toBeDefined();
      return feature!.geometry.coordinates.reduce(
        (total, polygon) => total + polygon.reduce((sum, ring) => sum + ring.length, 0),
        0,
      );
    };
    const totalVertices = territories.features.reduce(
      (total, feature) =>
        total +
        feature.geometry.coordinates.reduce(
          (sum, polygon) => sum + polygon.reduce((ringSum, ring) => ringSum + ring.length, 0),
          0,
        ),
      0,
    );
    expect(totalVertices).toBeGreaterThan(100_000);
    for (const id of ['england-commonwealth', 'scotland-1600', 'ireland-1600', 'france-1600', 'spain-1600', 'dutch-republic', 'habsburg-monarchy', 'poland-lithuania']) {
      expect(vertexCount(id), id).toBeGreaterThan(200);
    }
    expect(vertexCount('new-france')).toBeGreaterThan(5_000);
    expect(vertexCount('british-colonies-1607')).toBeGreaterThan(500);
    const england = territories.features.find((feature) => feature.properties.id === 'england-commonwealth')!;
    expect(england.geometry.coordinates.length).toBeGreaterThan(1);
    expect(england.properties.label_candidates?.length ?? 0).toBeGreaterThan(5);
  });
});

describe('dynamic historical labels', () => {
  it('never leaks modern UNITED KINGDOM / UNITED STATES / CANADA labels into 1654', () => {
    const labels = selectMapLabels(territories, 1654, 2.47);
    const names = labels.map((label) => label.name_en);
    for (const expected of ['ENGLAND', 'SCOTLAND', 'IRELAND', 'NEW FRANCE', 'NEW NETHERLAND', 'BRITISH COLONIES', 'NEW SPAIN', 'INDIGENOUS PEOPLES']) {
      expect(names, expected).toContain(expected);
    }
    for (const forbidden of ['UNITED KINGDOM', 'UNITED STATES', 'CANADA', 'DOMINION OF CANADA', 'BRITISH NORTH AMERICA']) {
      expect(names, forbidden).not.toContain(forbidden);
    }
    expect(labels.every((label) => getSnapshotYear(label.active_from) <= 1654)).toBe(true);
    expect(labels.every((label) => label.active_to === null || getSnapshotYear(label.active_to) >= 1654)).toBe(true);
  });

  it('shows the right era name at each requested checkpoint', () => {
    const namesAt = (year: number, zoom = 4) => selectMapLabels(territories, year, zoom).map((label) => label.name_en);
    expect(namesAt(1776)).toEqual(expect.arrayContaining(['UNITED STATES', 'GREAT BRITAIN', 'BRITISH NORTH AMERICA']));
    expect(namesAt(1776)).not.toContain('UNITED KINGDOM');
    expect(namesAt(1801)).toEqual(expect.arrayContaining(['UNITED KINGDOM', 'BATAVIAN REPUBLIC', 'UNITED STATES']));
    expect(namesAt(1861)).toEqual(expect.arrayContaining(['UNION', 'CONFEDERACY', 'BRITISH NORTH AMERICA']));
    expect(namesAt(1861)).not.toContain('DOMINION OF CANADA');
    expect(namesAt(1922)).toEqual(expect.arrayContaining(['UNITED KINGDOM', 'IRISH FREE STATE', 'DOMINION OF CANADA', 'SOVIET UNION']));
    expect(namesAt(1991)).toEqual(expect.arrayContaining(['RUSSIA', 'GERMANY', 'CANADA', 'IRELAND']));
    expect(namesAt(1991)).not.toContain('SOVIET UNION');
    expect(namesAt(2025)).toEqual(expect.arrayContaining(['UNITED STATES', 'CANADA', 'UNITED KINGDOM', 'FRANCE', 'SPAIN', 'GERMANY', 'TURKEY', 'RUSSIA']));
  });

  it('uses importance ordering, zoom ranges and bilingual ocean/settlement labels', () => {
    const labels = selectMapLabels(territories, 1654, 2.47);
    for (let index = 1; index < labels.length; index += 1) {
      expect(labels[index - 1].label_importance).toBeGreaterThanOrEqual(labels[index].label_importance);
    }
    expect(labels.find((label) => label.id === 'north-atlantic')).toMatchObject({
      name_zh: '北大西洋',
      name_en: 'NORTH ATLANTIC OCEAN',
      kind: 'ocean',
    });
    expect(BASE_MAP_LABELS.map((label) => label.id)).toEqual(expect.arrayContaining(['caribbean-sea', 'plymouth', 'dublin']));
    expect(BASE_MAP_LABELS.map((label) => label.id)).not.toContain('new-amsterdam');
    expect(labels.map((label) => label.id)).toEqual(expect.arrayContaining(['plymouth', 'dublin']));
    expect(getAllMapLabels(territories).length).toBeGreaterThan(labels.length);
    expect(getAllMapLabels(territories).map((label) => label.name_en)).toContain('UNITED KINGDOM');
    // Zoom reduces label density only; the overview still includes the major
    // European gallery (France/Spain/Dutch/Habsburg/Nordic).
    for (const zoom of [1.29, 2.29, 4]) {
      expect(selectMapLabels(territories, 1654, zoom).map((label) => label.name_en)).toEqual(
        expect.arrayContaining(['FRANCE', 'SPAIN', 'DUTCH REPUBLIC', 'SWEDEN', 'DENMARK–NORWAY']),
      );
    }
    // At regional zoom the parent UK/GB label remains alongside internal
    // regions (the main label stays available through map max zoom 12).
    const labels1845Regional = selectMapLabels(territories, 1845, 4.39).map((label) => label.name_en);
    expect(labels1845Regional).toContain('UNITED KINGDOM');
    expect(labels1845Regional).not.toContain('ENGLAND');
    const labels1845City = selectMapLabels(territories, 1845, 7.3).map((label) => label.name_en);
    for (const expected of ['UNITED KINGDOM', 'ENGLAND', 'SCOTLAND', 'WALES', 'IRELAND']) {
      expect(labels1845City).toContain(expected);
    }
    // City-level zoom keeps polity labels alive (max_zoom 12) so a local view
    // never loses the country name; runtime detail names take over at >=5.3.
    for (const zoom of [10, 12]) {
      const highZoom1654 = selectMapLabels(territories, 1654, zoom).map((label) => label.name_en);
      for (const expected of ['ENGLAND', 'FRANCE', 'DUTCH REPUBLIC', 'SPANISH NETHERLANDS']) {
        expect(highZoom1654, `${zoom}:${expected}`).toContain(expected);
      }
    }
    const england1630 = territories.features.find((feature) => feature.properties.id === 'england-1600')!;
    expect(england1630.properties.max_zoom).toBeGreaterThanOrEqual(10);
    expect(england1630.properties.detail_name_en).toBe('KINGDOM OF ENGLAND');
    expect(england1630.properties.detail_name_zh).toBe('英格兰王国');
    expect(territories.features.find((feature) => feature.properties.id === 'france-1600')!.properties.detail_name_en).toBe('KINGDOM OF FRANCE');
    expect(territories.features.find((feature) => feature.properties.id === 'great-britain-1707')!.properties.detail_name_en).toBe('KINGDOM OF GREAT BRITAIN');
    expect(territories.features.find((feature) => feature.properties.id === 'united-kingdom-1801')!.properties.detail_name_en).toBe('UNITED KINGDOM OF GREAT BRITAIN AND IRELAND');
    expect(england1630.properties.label_candidates!.length).toBeGreaterThanOrEqual(24);
  });
});

describe('historical key-place era filtering and names', () => {
  it('hides post-founding key places in 1654 and keeps early Atlantic settlements', () => {
    const visible1654 = places.filter((place) => place.key_place === true && isPlaceVisibleInYear(place, 1654)).map((place) => place.id);
    for (const hidden of ['chicago', 'los-angeles', 'san-francisco', 'washington-dc', 'philadelphia']) {
      expect(visible1654).not.toContain(hidden);
    }
    for (const shown of ['london', 'edinburgh', 'boston', 'new-york', 'jamestown']) {
      expect(visible1654).toContain(shown);
    }
    expect(isPlaceVisibleInYear(placeById.get('philadelphia') as Place, 1682)).toBe(true);
    expect(isPlaceVisibleInYear(placeById.get('philadelphia') as Place, 1681)).toBe(false);
    expect(isPlaceVisibleInYear(placeById.get('washington-dc') as Place, 1801)).toBe(true);
    expect(isPlaceVisibleInYear(placeById.get('chicago') as Place, 1861)).toBe(true);
    expect(isPlaceVisibleInYear(placeById.get('los-angeles') as Place, 1781)).toBe(true);
    expect(isPlaceVisibleInYear(placeById.get('los-angeles') as Place, 1780)).toBe(false);
    expect(isPlaceVisibleInYear(placeById.get('san-francisco') as Place, 1775)).toBe(false);
    expect(isPlaceVisibleInYear(placeById.get('gettysburg') as Place, 1863)).toBe(true);
  });

  it('uses New Amsterdam for New York in 1654 and restores the modern name after 1664', () => {
    const newYork = placeById.get('new-york') as Place;
    expect(getHistoricalPlaceDisplayName(newYork, 1654)).toEqual({
      name_zh: '新阿姆斯特丹',
      name_en: 'New Amsterdam',
      historical: true,
    });
    expect(getHistoricalPlaceDisplayName(newYork, 1700)).toEqual({
      name_zh: '纽约',
      name_en: 'New York City',
      historical: false,
    });
    expect(getHistoricalPlaceDisplayName(placeById.get('london') as Place, 1654).historical).toBe(false);
  });

  it('keeps legacy places without optional era fields visible on every year', () => {
    const legacy: Place = {
      id: 'legacy',
      name_zh: '旧地点',
      name_en: 'Legacy',
      lat: 0,
      lon: 0,
      key_place: false,
      aliases: [],
    };
    for (const year of [1600, 1654, 1900, 2025]) expect(isPlaceVisibleInYear(legacy, year)).toBe(true);
  });
});
