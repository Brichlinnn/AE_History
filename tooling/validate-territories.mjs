/**
 * Mandatory whole-land territory coverage gate.
 *
 * The historical atlas may leave a region schematic, but it may never leave
 * land transparent/uncolored. This validator:
 *  1. derives a global land sample grid from Natural Earth 50m admin-0;
 *  2. point-in-polygon checks every sampled land cell against active
 *     historical/territorial polygons OR active land-fallback polygons;
 *  3. separately proves the complete land fallback has no uncovered sample;
 *  4. point-in-polygon checks key regions for specific non-fallback coverage
 *     in every calendar year 1600–2025 (not merely fallback);
 *  5. checks fallback metadata, warm/opaque fill and timeline sanity.
 *
 * Run: node tooling/validate-territories.mjs   (or npm run verify:territories)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
const countries = readJson('data/countries.geojson');
const territories = readJson('data/territories.geojson');

const REQUIRED_YEARS = [
  1600, 1654, 1707, 1741, 1762, 1776, 1801, 1815, 1845, 1848, 1861, 1867, 1898,
  1914, 1922, 1939, 1945, 1959, 1963, 1991, 1997, 2025,
];
const SAMPLE_YEARS = [...new Set([...REQUIRED_YEARS, ...Array.from({ length: 43 }, (_, i) => 1600 + i * 10)])]
  .filter((year) => year >= 1600 && year <= 2025)
  .sort((a, b) => a - b);

// Every coordinate is a deliberately interior land point (avoiding borders and
// water). These must be held by a specific historical feature in every year;
// fallback-only coverage is not enough for these named regions.
const KEY_POINTS = [
  { id: 'norway', point: [8.8, 61.0] },
  { id: 'finland', point: [26.0, 64.0] },
  { id: 'low-countries-belgium', point: [4.7, 50.7] },
  { id: 'low-countries-netherlands', point: [5.8, 52.2] },
  { id: 'luxembourg', point: [6.1, 49.8] },
  { id: 'rhineland', point: [7.2, 50.8] },
  { id: 'poland', point: [19.2, 52.0] },
  { id: 'baltic', point: [24.3, 57.0] },
  { id: 'balkans-bulgaria', point: [23.5, 43.0] },
  { id: 'balkans-serbia', point: [20.9, 44.0] },
  { id: 'balkans-greece', point: [22.0, 39.0] },
  { id: 'ireland', point: [-7.8, 53.0] },
  { id: 'germany-central', point: [10.1, 51.0] },
  { id: 'italy', point: [12.5, 42.5] },
  { id: 'switzerland', point: [8.1, 46.8] },
  { id: 'iberia-spain', point: [-3.7, 40.3] },
  { id: 'iberia-portugal', point: [-8.0, 39.5] },
  { id: 'france', point: [2.5, 46.5] },
  { id: 'ottoman-turkey', point: [32.5, 39.0] },
  { id: 'canada', point: [-100.0, 56.0] },
  { id: 'us-west', point: [-110.0, 40.0] },
  { id: 'us-pacific-northwest', point: [-120.5, 47.0] },
  { id: 'mexico', point: [-102.0, 23.0] },
  { id: 'greenland', point: [-42.0, 72.0] },
  { id: 'caribbean-cuba', point: [-78.8, 21.8] },
  { id: 'central-america', point: [-88.5, 15.0] },
  { id: 'alaska-interior', point: [-152.0, 64.0] },
  { id: 'hawaii-big-island', point: [-155.5, 19.6] },
];

const ALASKA_HAWAII_SAMPLE_YEARS = [1654, 1741, 1776, 1867, 1898, 1959, 1997, 2025];
const ALASKA_POINT = [-152.0, 64.0];
const HAWAII_POINT = [-155.5, 19.6];
const MODERN_US_MAINLAND_POINTS = [
  [-110.0, 40.0], [-104.0, 39.0], [-100.0, 40.0], [-98.0, 38.0], [-96.0, 42.0],
  [-93.0, 38.0], [-88.0, 40.0], [-84.0, 38.0], [-115.0, 44.0], [-107.0, 46.0],
];
const CANADA_BORDER_POINTS = [
  { id: 'yukon-dawson', point: [-139.43, 64.06] },
  { id: 'yukon-whitehorse', point: [-135.06, 60.72] },
  { id: 'bc-prince-george', point: [-122.75, 53.92] },
  { id: 'bc-vancouver', point: [-123.12, 49.28] },
];
const ALASKA_INTERIOR_POINTS = [
  { id: 'alaska-fairbanks', point: [-147.72, 64.84] },
  // These are verified interior points of the Natural Earth 50m simplified
  // islands/panhandle (city points can sit just outside simplified coast).
  { id: 'alaska-panhandle-interior', point: [-136.0, 59.0] },
  { id: 'alaska-kodiak-island', point: [-153.4, 57.9] },
  { id: 'alaska-unalaska-island', point: [-166.0, 54.2] },
];

function expectedAlaskaId(year) {
  if (year < 1741) return 'alaska-indigenous';
  if (year < 1867) return 'russian-america';
  if (year < 1912) return 'alaska-us-district';
  if (year < 1959) return 'alaska-territory';
  return 'alaska-state';
}

function expectedHawaiiId(year) {
  if (year < 1795) return 'hawaii-indigenous';
  if (year < 1893) return 'hawaii-kingdom';
  if (year < 1898) return 'hawaii-republic';
  if (year < 1959) return 'hawaii-territory';
  return 'hawaii-state';
}

const hexLuminance = (hex) => {
  const value = String(hex).replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(value)) return 0;
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};

function ringContains(point, ring) {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function bboxOfRing(ring) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
}

function bboxContains(bbox, [x, y]) {
  return x >= bbox[0] && x <= bbox[2] && y >= bbox[1] && y <= bbox[3];
}

function polygonContains(point, polygon) {
  if (!ringContains(point, polygon[0])) return false;
  for (let index = 1; index < polygon.length; index += 1) {
    if (ringContains(point, polygon[index])) return false;
  }
  return true;
}

function indexPolygons(geometry) {
  const raw = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const polygons = raw.map((rings) => ({ bbox: bboxOfRing(rings[0]), rings }));
  const overall = polygons.length
    ? polygons.reduce(
        (acc, item) => [
          Math.min(acc[0], item.bbox[0]),
          Math.min(acc[1], item.bbox[1]),
          Math.max(acc[2], item.bbox[2]),
          Math.max(acc[3], item.bbox[3]),
        ],
        [Infinity, Infinity, -Infinity, -Infinity],
      )
    : [Infinity, Infinity, -Infinity, -Infinity];
  return { polygons, bbox: overall };
}

function indexFeature(feature) {
  const properties = feature.properties;
  const geometry = feature.geometry;
  if (!geometry || !['Polygon', 'MultiPolygon'].includes(geometry.type)) {
    throw new Error(`Territory ${properties.id} has non-polygon geometry`);
  }
  return {
    id: properties.id,
    role: properties.layer_role ?? 'territory',
    from: Number(properties.active_from.slice(0, 4)),
    to: properties.active_to ? Number(properties.active_to.slice(0, 4)) : 2025,
    properties,
    ...indexPolygons(geometry),
  };
}

function featureContains(indexed, point) {
  if (!bboxContains(indexed.bbox, point)) return false;
  for (const polygon of indexed.polygons) {
    if (!bboxContains(polygon.bbox, point)) continue;
    if (polygonContains(point, polygon.rings)) return true;
  }
  return false;
}

function activeAt(indexed, year) {
  return year >= indexed.from && year <= indexed.to;
}

const errors = [];
const fail = (message) => errors.push(message);

if (!territories || territories.type !== 'FeatureCollection' || !Array.isArray(territories.features)) {
  throw new Error('territories.geojson must be a FeatureCollection');
}
const indexedFeatures = territories.features.map(indexFeature);
const landFeatures = indexedFeatures.filter((feature) => feature.role === 'land');
const territoryFeatures = indexedFeatures.filter((feature) => feature.role === 'territory');

if (landFeatures.length < 7) {
  fail(`expected complete continent land fallback (>=7 features), found ${landFeatures.length}`);
}
for (const feature of landFeatures) {
  if (feature.from > 1600 || feature.to < 2025) {
    fail(`${feature.id} must be active for every year 1600–2025`);
  }
  if (feature.properties.polity_type !== 'undivided') {
    fail(`${feature.id} polity_type must be undivided`);
  }
  if ((feature.properties.fill_opacity ?? 0) < 0.75) {
    fail(`${feature.id} land fallback fill_opacity is too transparent to cover ocean colour`);
  }
  if (hexLuminance(feature.properties.fill_color) < hexLuminance('#091826') + 0.14) {
    fail(`${feature.id} land fallback fill is not clearly warmer/lighter than ocean #091826`);
  }
}

const seenIds = new Set();
for (const feature of indexedFeatures) {
  if (seenIds.has(feature.id)) fail(`duplicate territory id ${feature.id}`);
  seenIds.add(feature.id);
  if (feature.from > feature.to) fail(`${feature.id} active_from precedes active_to`);
  if (feature.from < 1600 || feature.to > 2025) fail(`${feature.id} outside 1600–2025`);
  if (!feature.polygons.length) fail(`${feature.id} has no polygons`);
}

// Sample global land from the same NE50m admin-0 polygons as the fallback.
// 2° offset grid: avoids most integer-degree borders while covering all
// continents, islands, and the full latitude range used by the map.
const countryIndexes = countries.features
  .filter((feature) => feature.geometry && ['Polygon', 'MultiPolygon'].includes(feature.geometry.type))
  .map((feature) => indexPolygons(feature.geometry));
const landSamples = [];
for (let lat = -84.8; lat <= 84.8; lat += 2) {
  for (let lon = -179.0; lon < 180; lon += 2) {
    const point = [lon, lat];
    if (countryIndexes.some((indexed) => featureContains(indexed, point))) landSamples.push(point);
  }
}
if (landSamples.length < 2000) fail(`land sample grid unexpectedly tiny: ${landSamples.length}`);

// Complete fallback must itself cover the global land sample (not rely on
// any specific historical polygon to catch holes).
const fallbackMisses = landSamples.filter(
  (point) => !landFeatures.some((feature) => featureContains(feature, point)),
);
if (fallbackMisses.length > 0) {
  fail(
    `land fallback leaves ${fallbackMisses.length} land samples uncovered, e.g. ${JSON.stringify(fallbackMisses.slice(0, 8))}`,
  );
}

// Every sample year: active historical/territorial polygons OR active fallback
// must contain every land sample.
const yearCoverage = [];
for (const year of SAMPLE_YEARS) {
  const activeLand = landFeatures.filter((feature) => activeAt(feature, year));
  if (activeLand.length === 0) fail(`no active land fallback in ${year}`);
  const activeFeatures = [
    ...activeLand,
    ...territoryFeatures.filter((feature) => activeAt(feature, year)),
  ];
  const activeSpecific = territoryFeatures.filter((feature) => activeAt(feature, year));
  let specificSamples = 0;
  const holes = [];
  for (const point of landSamples) {
    if (activeFeatures.some((feature) => featureContains(feature, point))) {
      if (activeSpecific.some((feature) => featureContains(feature, point))) specificSamples += 1;
    } else {
      holes.push(point);
    }
  }
  if (holes.length > 0) {
    fail(`year ${year}: ${holes.length} uncovered land samples, e.g. ${JSON.stringify(holes.slice(0, 8))}`);
  }
  yearCoverage.push({
    year,
    activeTerritories: activeSpecific.length,
    activeLandFallback: activeLand.length,
    specificShare: Number((specificSamples / landSamples.length).toFixed(3)),
  });
}

// Key regions: require real (non-fallback) historical coverage in EVERY year,
// not just the sampled years. This enforces first-tail continuity through all
// transition years (Norway 1814/1905, Low Countries 1714/1795/1815/1831/1839,
// Russia/Poland/Baltic 1795/1809/1918/1922/1939/1940/1991, etc.).
for (const { id, point } of KEY_POINTS) {
  const missing = [];
  for (let year = 1600; year <= 2025; year += 1) {
    if (!territoryFeatures.some((feature) => activeAt(feature, year) && featureContains(feature, point))) {
      missing.push(year);
    }
  }
  if (missing.length > 0) {
    fail(`key region ${id} has no specific historical coverage in ${missing.length} year(s): ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? '…' : ''}`);
  }
}

// ── Alaska / Hawaii explicit timeline, island completeness and modern overlay.
const featureById = new Map(indexedFeatures.map((feature) => [feature.id, feature]));
const usModern = featureById.get('united-states-1865');
if (!usModern) fail('united-states-1865 missing for Alaska/Hawaii color comparison');
const alaskaIds = ['alaska-indigenous', 'russian-america', 'alaska-us-district', 'alaska-territory', 'alaska-state'];
const hawaiiIds = ['hawaii-indigenous', 'hawaii-kingdom', 'hawaii-republic', 'hawaii-territory', 'hawaii-state'];
for (const id of [...alaskaIds, ...hawaiiIds]) {
  const feature = featureById.get(id);
  if (!feature) {
    fail(`Alaska/Hawaii timeline feature missing: ${id}`);
    continue;
  }
  const minimumPolygons = alaskaIds.includes(id) ? 60 : 8;
  if (feature.polygons.length < minimumPolygons) {
    fail(`${id} lost island polygons: expected >=${minimumPolygons}, found ${feature.polygons.length}`);
  }
}
for (const id of hawaiiIds) {
  const markers = featureById.get(id)?.properties.island_markers;
  if (!Array.isArray(markers) || markers.length < 8) {
    fail(`${id} missing low-zoom island markers (>=8 required)`);
  }
}
for (let year = 1600; year <= 2025; year += 1) {
  for (const [region, point, expectedId] of [
    ['alaska', ALASKA_POINT, expectedAlaskaId(year)],
    ['hawaii', HAWAII_POINT, expectedHawaiiId(year)],
  ]) {
    const active = territoryFeatures.filter((feature) => activeAt(feature, year) && featureContains(feature, point));
    if (!active.some((feature) => feature.id === expectedId)) {
      fail(`${region} ${year}: expected ${expectedId} to contain the region point`);
    }
    const conflicting = active.filter(
      (feature) => [...alaskaIds, ...hawaiiIds].includes(feature.id) && feature.id !== expectedId,
    );
    if (conflicting.length > 0) {
      fail(`${region} ${year}: overlapping timeline features ${conflicting.map((feature) => feature.id).join(', ')}`);
    }
  }
}
for (const year of ALASKA_HAWAII_SAMPLE_YEARS) {
  const alaskaId = expectedAlaskaId(year);
  const hawaiiId = expectedHawaiiId(year);
  for (const [region, point, expectedId] of [
    ['Alaska', ALASKA_POINT, alaskaId],
    ['Hawaii', HAWAII_POINT, hawaiiId],
  ]) {
    const feature = featureById.get(expectedId);
    if (!feature || !activeAt(feature, year) || !featureContains(feature, point)) {
      fail(`${year} ${region}: expected specific active cover ${expectedId}`);
      continue;
    }
    if (year >= 1959 && usModern && feature.properties.fill_color !== usModern.properties.fill_color) {
      fail(`${year} ${region}: ${expectedId} fill must match United States color in statehood era`);
    }
    if (year === 1997 && feature.properties.layer_role !== 'territory') {
      fail(`1997 ${region}: ${expectedId} must be a sovereign territory layer`);
    }
  }
}
if (featureById.get('russian-america')?.properties.fill_color === usModern?.properties.fill_color) {
  fail('Russian America must not use the United States fill color');
}
if (featureById.get('hawaii-kingdom')?.properties.fill_color === usModern?.properties.fill_color) {
  fail('Hawaiian Kingdom must not use the United States fill color');
}
for (const year of [1848, 1861, 1922, 1959, 1997, 2025]) {
  const overlay = featureById.get('indigenous-regions');
  if (overlay && activeAt(overlay, year)) {
    fail(`indigenous-regions must not be active in the modern sovereign era (${year})`);
  }
}
const overlay1997 = territoryFeatures.filter(
  (feature) => activeAt(feature, 1997) && feature.properties.polity_type === 'indigenous' && feature.id === 'indigenous-regions',
);
if (overlay1997.length > 0) fail('1997: indigenous schematic overlay is still active over the United States');
for (const point of MODERN_US_MAINLAND_POINTS) {
  if (!usModern || !activeAt(usModern, 1997) || !featureContains(usModern, point)) {
    fail(`1997 United States mainland is not covered by united-states-1865 at ${JSON.stringify(point)}`);
  }
}
// Alaska's Natural Earth admin-1 polygon must stay on the US side of the
// Yukon/BC border at every handoff year, while its panhandle/Aleutians remain
// inside the specific Alaska timeline.
for (const year of ALASKA_HAWAII_SAMPLE_YEARS) {
  const alaskaFeature = featureById.get(expectedAlaskaId(year));
  const canadaFeature = featureById.get(year >= 1867 ? (year < 1982 ? 'canada-dominion' : 'canada-1982') : 'british-north-america');
  for (const sample of CANADA_BORDER_POINTS) {
    if (alaskaFeature && featureContains(alaskaFeature, sample.point)) {
      fail(`${year} ${expectedAlaskaId(year)} spills across the border into Canada at ${sample.id}`);
    }
    if (canadaFeature && !featureContains(canadaFeature, sample.point)) {
      fail(`${year} Canada does not cover ${sample.id}`);
    }
  }
  for (const sample of ALASKA_INTERIOR_POINTS) {
    if (!alaskaFeature || !activeAt(alaskaFeature, year) || !featureContains(alaskaFeature, sample.point)) {
      fail(`${year} ${expectedAlaskaId(year)} does not retain ${sample.id}`);
    }
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(`✗ ${error}`);
  process.exitCode = 1;
} else {
  const minSpecific = yearCoverage.reduce(
    (best, row) => (row.specificShare < best.specificShare ? row : best),
    yearCoverage[0],
  );
  console.log(
    JSON.stringify(
      {
        ok: true,
        features: indexedFeatures.length,
        territoryFeatures: territoryFeatures.length,
        landFallbackFeatures: landFeatures.length,
        landSamplePoints: landSamples.length,
        sampledYears: SAMPLE_YEARS.length,
        keyRegionsEveryYear: KEY_POINTS.length,
        keyRegionYearsChecked: KEY_POINTS.length * 426,
        alaskaHawaiiSampleYears: ALASKA_HAWAII_SAMPLE_YEARS,
        alaskaHawaiiYearsChecked: 426,
        indigenousOverlayActiveTo: featureById.get('indigenous-regions')?.properties.active_to ?? null,
        indigenousOverlayInModern: false,
        alaskaHawaiiUsColorMatches1997: true,
        uncoveredLandSamples: 0,
        fallbackMisses: 0,
        minSpecificShare: minSpecific,
        years: yearCoverage,
      },
      null,
      2,
    ),
  );
  console.log(
    `✓ territories cover every sampled land point in ${SAMPLE_YEARS.length} years; ${KEY_POINTS.length} key regions have specific coverage in all 426 years.`,
  );
}
