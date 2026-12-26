import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getAllMapLabels, selectActiveTerritories, selectMapLabels } from '../../src/lib/historicalMap';
import type { TerritoryCollection, TerritoryFeature } from '../../src/lib/historicalMap';

const root = path.resolve(__dirname, '..', '..');
const territories = JSON.parse(
  fs.readFileSync(path.join(root, 'data', 'territories.geojson'), 'utf8'),
) as TerritoryCollection;

type Ring = number[][];
function ringContains(point: [number, number], ring: Ring): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const bboxCache = new WeakMap<TerritoryFeature, [number, number, number, number]>();
function featureBBox(feature: TerritoryFeature): [number, number, number, number] {
  const cached = bboxCache.get(feature);
  if (cached) return cached;
  const rings = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const ring of rings) {
    for (const coordinate of ring[0] as Ring) {
      minX = Math.min(minX, coordinate[0]);
      maxX = Math.max(maxX, coordinate[0]);
      minY = Math.min(minY, coordinate[1]);
      maxY = Math.max(maxY, coordinate[1]);
    }
  }
  const bbox: [number, number, number, number] = [minX, minY, maxX, maxY];
  bboxCache.set(feature, bbox);
  return bbox;
}
function featureContains(feature: TerritoryFeature, point: [number, number]): boolean {
  const bbox = featureBBox(feature);
  if (point[0] < bbox[0] || point[0] > bbox[2] || point[1] < bbox[1] || point[1] > bbox[3]) return false;
  const rings = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  return rings.some(
    (polygon) => ringContains(point, polygon[0] as Ring) && !polygon.slice(1).some((hole) => ringContains(point, hole as Ring)),
  );
}
const specificIdsContaining = (year: number, point: [number, number]): string[] =>
  selectActiveTerritories(territories, year)
    .filter((feature) => feature.properties.layer_role === 'territory' && featureContains(feature, point))
    .map((feature) => feature.properties.id);
const idsAt = (year: number): string[] =>
  selectActiveTerritories(territories, year).map((feature) => feature.properties.id);

describe('systematic territory coverage (1600–2025)', () => {
  it('has an always-on, opaque, warm global land fallback with low-contrast fallback labels', () => {
    const lands = territories.features.filter((feature) => feature.properties.layer_role === 'land');
    expect(lands).toHaveLength(7);
    for (const year of [1600, 1654, 1801, 1848, 1914, 1945, 1991, 2025]) {
      expect(idsAt(year).filter((id) => id.startsWith('land-fallback-'))).toHaveLength(7);
    }
    for (const feature of lands) {
      expect(feature.properties.polity_type).toBe('undivided');
      expect(feature.properties.active_from.slice(0, 4)).toBe('1600');
      expect(feature.properties.active_to).toBeNull();
      expect(feature.properties.fill_opacity).toBeGreaterThanOrEqual(0.75);
      expect(feature.properties.fill_color).not.toBe('#091826');
      expect(feature.properties.source_url).toContain('naturalearthdata.com');
    }
    const labels = getAllMapLabels(territories);
    const africa = labels.find((label) => label.id === 'land-fallback-africa');
    expect(africa).toMatchObject({ kind: 'fallback', layer_role: 'land' });
    expect(africa?.label_importance).toBeLessThan(2);
    expect(selectMapLabels(territories, 1848, 2.47).some((label) => label.kind === 'fallback')).toBe(true);
  });

  it('covers every named key region with specific historical polygons in every year', () => {
    const keyPoints: Array<[string, [number, number]]> = [
      ['norway', [8.8, 61.0]],
      ['finland', [26.0, 64.0]],
      ['belgium', [4.7, 50.7]],
      ['netherlands', [5.8, 52.2]],
      ['rhineland', [7.2, 50.8]],
      ['poland', [19.2, 52.0]],
      ['baltic', [24.3, 57.0]],
      ['bulgaria', [23.5, 43.0]],
      ['ireland', [-7.8, 53.0]],
      ['germany-central', [10.1, 51.0]],
      ['italy', [12.5, 42.5]],
      ['canada', [-100.0, 56.0]],
      ['us-west', [-110.0, 40.0]],
      ['us-northwest', [-120.5, 47.0]],
      ['mexico', [-102.0, 23.0]],
      ['greenland', [-42.0, 72.0]],
      ['caribbean', [-78.8, 21.8]],
    ];
    const missing: string[] = [];
    for (const [name, point] of keyPoints) {
      for (let year = 1600; year <= 2025; year += 1) {
        if (specificIdsContaining(year, point).length === 0) missing.push(`${name}:${year}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('hands off specific polities without gaps at the key transition years', () => {
    expect(idsAt(1713)).toContain('spanish-netherlands');
    expect(idsAt(1714)).toContain('austrian-netherlands');
    expect(idsAt(1794)).toContain('austrian-netherlands');
    expect(idsAt(1795)).toContain('french-low-countries');
    expect(idsAt(1814)).toContain('french-low-countries');
    expect(idsAt(1815)).toContain('united-netherlands');
    expect(idsAt(1830)).toContain('united-netherlands');
    expect(idsAt(1831)).toEqual(expect.arrayContaining(['belgium-1831', 'netherlands-1831']));
    expect(idsAt(1839)).toEqual(expect.arrayContaining(['belgium-1839', 'luxembourg-1839']));

    expect(idsAt(1808)).toContain('finland-sweden');
    expect(idsAt(1809)).toContain('finland-russian-1809');
    expect(idsAt(1813)).toContain('denmark-norway');
    expect(idsAt(1814)).toContain('sweden-norway-1814');
    expect(idsAt(1904)).toContain('sweden-norway-1814');
    expect(idsAt(1905)).toEqual(expect.arrayContaining(['sweden-1905', 'norway-1905']));

    expect(idsAt(1700)).toContain('holy-roman-empire');
    expect(idsAt(1701)).toContain('prussia-1701');
    expect(idsAt(1701)).not.toContain('holy-roman-empire');
    expect(idsAt(1710)).not.toContain('holy-roman-empire');
    expect(idsAt(1794)).toContain('poland-lithuania');
    expect(idsAt(1795)).toContain('russian-empire-western');
    expect(idsAt(1808)).toContain('russian-empire-western');
    expect(idsAt(1809)).toContain('russian-empire-imperial');
    expect(idsAt(1917)).toContain('russian-empire-imperial');
    expect(idsAt(1918)).toEqual(expect.arrayContaining(['russian-sfsr', 'poland-1918', 'baltic-states-1918']));
    expect(idsAt(1922)).toContain('soviet-union');
    expect(idsAt(1939)).toContain('poland-occupation');
    expect(idsAt(1940)).toContain('soviet-union-1940');
    expect(idsAt(1945)).toEqual(expect.arrayContaining(['poland-1945', 'soviet-union-1940']));
    expect(idsAt(1990)).toContain('soviet-union-1940');
    expect(idsAt(1991)).toContain('post-soviet-states');
    expect(idsAt(1992)).toContain('post-yugoslav-states');
    expect(idsAt(1815)).toContain('italian-states-1815');
    expect(idsAt(1861)).toContain('kingdom-italy');
    expect(idsAt(1946)).toContain('italian-republic');
    expect(idsAt(1847)).toEqual(expect.arrayContaining(['mexican-north-1821', 'pacific-northwest-peoples']));
    expect(idsAt(1848)).not.toContain('mexican-north-1821');
  });
});
