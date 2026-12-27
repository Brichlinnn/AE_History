/**
 * High-quality but deliberately schematic historical territories.
 *
 * Geometry is built offline from bundled Natural Earth 1:50m country/state
 * polygons (public domain). Modern shapes are unioned/dissolved into rough
 * historical polities, clipped to real coastlines and lightly rounded. These
 * are still illustrative seed polygons, never surveyed historical borders.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import polygonClipping from 'polygon-clipping';
import polylabelModule from 'polylabel';
import { places } from './places.mjs';

const polylabel = polylabelModule.default ?? polylabelModule;
const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(sourceDir, name), 'utf8'));
const definitions = readJson('territoryDefinitions.json');
const coverageDefinitions = readJson('territoryCoverageDefinitions.json');
const PLACE_ANCHORS = places.map((place) => [place.lon, place.lat]);
const admin0 = JSON.parse(fs.readFileSync(path.join(sourceDir, '../../data/countries.geojson'), 'utf8'));
const admin1 = readJson('geodata/ne_50m_admin_1_states_provinces.geojson');

const asMulti = (geometry) => ({
  type: 'MultiPolygon',
  coordinates: geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates,
});
const fromPolygons = (polygons) => ({ type: 'MultiPolygon', coordinates: polygons });
const bboxOfPolygon = (polygon) => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of polygon[0]) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
};
const filterComponents = (multi, predicate) =>
  fromPolygons(multi.coordinates.filter((polygon) => predicate(bboxOfPolygon(polygon))));
const inBox = (bbox, [minX, minY, maxX, maxY]) =>
  bbox[2] >= minX && bbox[0] <= maxX && bbox[3] >= minY && bbox[1] <= maxY;

const admin0ByCode = new Map(
  admin0.features.map((feature) => [feature.properties.ADM0_A3, asMulti(feature.geometry)]),
);
const admin1ByIso = new Map(
  admin1.features.filter((feature) => feature.properties.iso_3166_2).map((feature) => [feature.properties.iso_3166_2, asMulti(feature.geometry)]),
);
const country = (code) => {
  const geometry = admin0ByCode.get(code);
  if (!geometry) throw new Error(`Natural Earth 50m country missing: ${code}`);
  return geometry;
};
const countryIn = (code, box) => filterComponents(country(code), (bbox) => inBox(bbox, box));
const states = (codes) => {
  const missing = codes.filter((code) => !admin1ByIso.has(code));
  if (missing.length) throw new Error(`Natural Earth 50m admin1 missing: ${missing.join(', ')}`);
  return union([...codes.map((code) => admin1ByIso.get(code))]);
};
const union = (geometries) => {
  const polygons = geometries.flatMap((geometry) => geometry.coordinates);
  if (polygons.length === 0) throw new Error('Cannot union empty geometry');
  if (polygons.length === 1) return fromPolygons(polygons);
  return fromPolygons(polygonClipping.union(polygons[0], ...polygons.slice(1)));
};
const intersection = (a, b) => fromPolygons(polygonClipping.intersection(a.coordinates, b.coordinates));
const difference = (a, b) => fromPolygons(polygonClipping.difference(a.coordinates, b.coordinates));
// ── British Isles: separate the real Great Britain and Ulster coast polygons.
const uk = country('GBR');
const inUlster = (bbox) => bbox[0] > -8.9 && bbox[2] < -5.2 && bbox[1] > 53.7 && bbox[3] < 55.7;
const northernIreland = filterComponents(uk, inUlster);
const greatBritain = filterComponents(uk, (bbox) => !inUlster(bbox));
const scotlandClip = fromPolygons([[[
  [-16, 54.55], [-4.7, 54.55], [-3.8, 54.8], [-3.2, 54.88], [-2.8, 55.06],
  [-2.45, 55.23], [-2.18, 55.42], [-2.0, 55.64], [-1.88, 55.79], [-1.0, 55.92],
  [0, 56.15], [2, 56.6], [4, 62], [-16, 62], [-16, 54.55],
]]]);
const scotland = intersection(greatBritain, scotlandClip);
const englandWales = difference(greatBritain, scotland);
// Wales' coastline still comes from the 50m Great Britain polygon. Its land
// border with England is a deliberately approximate Dee–Severn line; this is
// internal detail only (seed) and never changes the outer UK/GB coastline.
const walesClip = fromPolygons([[[
  [-9.5, 51.2], [-2.55, 51.55], [-2.7, 51.78], [-2.95, 52.0], [-3.22, 52.3],
  [-3.3, 52.65], [-3.28, 53.05], [-3.15, 53.3], [-3.4, 53.55], [-9.5, 53.55],
  [-9.5, 51.2],
]]]);
const wales = intersection(englandWales, walesClip);
const england = difference(englandWales, wales);
const irelandIsland = union([country('IRL'), northernIreland]);
const irelandRepublic = country('IRL');

// ── State-based unions for North America (all use 1:50m admin1 shapes).
const COLONIES = ['US-ME', 'US-NH', 'US-MA', 'US-RI', 'US-CT', 'US-NY', 'US-NJ', 'US-PA', 'US-DE', 'US-MD', 'US-VA', 'US-WV', 'US-NC', 'US-SC', 'US-GA'];
const DUTCH_STATES = ['US-NY', 'US-NJ', 'US-DE'];
const BRITISH_EARLY_STATES = COLONIES.filter((code) => !DUTCH_STATES.includes(code));
const BRITISH_LATE_STATES = COLONIES;
const US_1783_EXTRA = ['US-OH', 'US-IN', 'US-IL', 'US-MI', 'US-WI', 'US-KY', 'US-TN'];
const US_1803_EXTRA = ['US-LA', 'US-AR', 'US-MO', 'US-IA', 'US-MN', 'US-ND', 'US-SD', 'US-NE', 'US-KS', 'US-OK', 'US-CO', 'US-WY', 'US-MT'];
const US_1819_EXTRA = ['US-FL', 'US-MS', 'US-AL'];
const LOWER_48 = admin1.features
  .filter((feature) => feature.properties.iso_3166_2?.startsWith('US-'))
  .map((feature) => feature.properties.iso_3166_2)
  .filter((code) => !['US-AK', 'US-HI'].includes(code));
const CONFEDERATE = ['US-TX', 'US-AR', 'US-LA', 'US-MS', 'US-AL', 'US-GA', 'US-FL', 'US-SC', 'US-NC', 'US-VA', 'US-TN'];
const UNION_STATES = LOWER_48.filter((code) => !CONFEDERATE.includes(code));
const US_1776 = states(COLONIES);
const US_1783 = states([...COLONIES, ...US_1783_EXTRA]);
const US_1803 = states([...COLONIES, ...US_1783_EXTRA, ...US_1803_EXTRA]);
const US_1819 = states([...COLONIES, ...US_1783_EXTRA, ...US_1803_EXTRA, ...US_1819_EXTRA]);
const US_1848 = states(LOWER_48);
const UNION_GEOMETRY = states(UNION_STATES);
const CONFEDERATE_GEOMETRY = states(CONFEDERATE);
const US_1865 = states(LOWER_48);
// Alaska and Hawaii are separate Natural Earth admin-1 units. Their full
// island chains are retained (keep_tiny below) so Aleutian/Hawaiian polygons
// are not silently pruned by the area cleanup.
const alaska = admin1ByIso.get('US-AK');
const hawaii = admin1ByIso.get('US-HI');
if (!alaska || !hawaii) throw new Error('Natural Earth 50m Alaska/Hawaii admin1 geometry missing');
const NEW_FRANCE_STATES = ['US-WI', 'US-MI', 'US-IL', 'US-IN', 'US-OH', 'US-MN', 'US-IA', 'US-MO', 'US-AR', 'US-LA'];
const NEW_SPAIN_STATES = ['US-CA', 'US-NV', 'US-UT', 'US-AZ', 'US-NM', 'US-CO', 'US-TX'];
const INDIGENOUS_STATES = ['US-MT', 'US-ND', 'US-SD', 'US-WY', 'US-NE', 'US-KS', 'US-OK', 'US-IA', 'US-MN'];
const canada = country('CAN');
const mexico = country('MEX');
const florida = states(['US-FL']);
const newFrance = union([canada, states(NEW_FRANCE_STATES)]);
const mexicanNorth = states(NEW_SPAIN_STATES);
const newSpain = union([mexico, mexicanNorth]);
const indigenous = states(INDIGENOUS_STATES);
const pacificNorthwest = states(['US-WA', 'US-OR', 'US-ID']);

// ── Europe and surrounding powers, based on real modern coastlines.
const france = countryIn('FRA', [-10, 41, 10, 52.5]);
const spain = countryIn('ESP', [-11, 35, 5, 44.5]);
const portugal = countryIn('PRT', [-10, 36, -6, 43]);
const netherlands = countryIn('NLD', [3, 50, 8, 54]);
const sweden = countryIn('SWE', [10, 55, 25, 70]);
const denmark = countryIn('DNK', [7, 54, 16, 58.5]);
const norway = countryIn('NOR', [4, 57, 32, 72]);
const prussia = country('DEU');
const germanEmpire = country('DEU');
const germany1919 = country('DEU');
const germany1991 = country('DEU');
const germanyClipWest = fromPolygons([[[
  [5.5, 55.5], [10.65, 55.3], [10.75, 53.8], [10.25, 53.0], [10.1, 52.0], [10.5, 51.0],
  [10.0, 50.4], [12.0, 50.25], [12.4, 49.0], [13.8, 48.5], [13.8, 46], [5.5, 46], [5.5, 55.5],
]]]);
const westGermany = intersection(germanyClipWest, prussia);
const eastGermany = difference(prussia, westGermany);
const habsburg = union(['AUT', 'HUN', 'CZE', 'SVK', 'SVN', 'HRV', 'BIH'].map(country));
const austria = country('AUT');
const russia = country('RUS');
const ottoman = country('TUR');
const turkey = country('TUR');
const polandLithuania = union(['POL', 'LTU', 'BLR', 'UKR', 'LVA', 'EST'].map(country));
const britishIndia = union(['IND', 'PAK', 'BGD'].map(country));
const india = country('IND');
const pakistan = country('PAK');

// ── Systematic 1600–2025 coverage additions. Composite regional shapes are
// deliberately schematic: they dissolve modern NE admin-0 units into broad
// historical macro-polities so no land has to fall through to the fallback.
const finland = country('FIN');
const iceland = country('ISL');
const greenland = country('GRL');
const italy = country('ITA');
const swedenNorway = union([sweden, norway]);
const lowCountriesSouth = union([country('BEL'), country('LUX')]);
const unitedNetherlands = union([netherlands, lowCountriesSouth]);
const prussianMonarchyGeometry = union([country('DEU'), countryIn('RUS', [19, 54, 23, 56])]);
const switzerland = country('CHE');
const holyRomanEmpire = country('DEU');
const germanConfederation = union([country('DEU'), country('AUT'), country('CZE')]);
const balticStates = union(['EST', 'LVA', 'LTU'].map(country));
const russiaWestUnion = union([
  'RUS', 'BLR', 'UKR', 'LTU', 'LVA', 'EST', 'POL', 'MDA',
  'GEO', 'ARM', 'AZE', 'KAZ', 'UZB', 'TKM', 'KGZ', 'TJK',
].map(country));
const russianEmpireImperial = union([russiaWestUnion, finland]);
const sovietCore = union([
  'RUS', 'UKR', 'BLR', 'MDA', 'GEO', 'ARM', 'AZE',
  'KAZ', 'UZB', 'TKM', 'KGZ', 'TJK',
].map(country));
const sovietUnionFull = union([sovietCore, balticStates]);
const postSovietStates = union([
  'UKR', 'BLR', 'MDA', 'EST', 'LVA', 'LTU', 'GEO', 'ARM', 'AZE',
  'KAZ', 'UZB', 'TKM', 'KGZ', 'TJK',
].map(country));
const ottomanBalkans1600 = union(['GRC', 'BGR', 'SRB', 'ROU', 'ALB', 'MKD', 'MNE'].map(country));
const ottomanBalkans1830 = union(['BGR', 'SRB', 'ROU', 'ALB', 'MKD', 'MNE'].map(country));
const ottomanBalkansLate = union(['ALB', 'MKD'].map(country));
const serbiaAndMacedonia = union(['SRB', 'MKD'].map(country));
const yugoslavia = union(['SVN', 'HRV', 'BIH', 'SRB', 'MNE', 'MKD'].map(country));
const caribbeanColonies = union(
  admin0.features
    .filter((feature) => feature.properties.SUBREGION === 'Caribbean')
    .map((feature) => asMulti(feature.geometry)),
);
const centralAmerica = union(
  admin0.features
    .filter(
      (feature) =>
        feature.properties.SUBREGION === 'Central America' && feature.properties.ADM0_A3 !== 'MEX',
    )
    .map((feature) => asMulti(feature.geometry)),
);

// Complete land fallback: every Natural Earth 50m admin-0 land polygon,
// grouped by continent. Deliberately not simplified; the fallback uses the
// exact same coastlines as the historical unions above.
const SEVEN_SEAS_REGION = {
  SGS: 'South America',
  ATF: 'Antarctica',
  IOT: 'Asia',
  SHN: 'Africa',
  SYC: 'Africa',
  MUS: 'Africa',
  MDV: 'Asia',
};
const LAND_FALLBACK_IDS = {
  Africa: 'land-fallback-africa',
  Asia: 'land-fallback-asia',
  Europe: 'land-fallback-europe',
  'North America': 'land-fallback-north-america',
  'South America': 'land-fallback-south-america',
  Oceania: 'land-fallback-oceania',
  Antarctica: 'land-fallback-antarctica',
};
const landFallbackPolygons = new Map();
for (const feature of admin0.features) {
  const properties = feature.properties;
  let continent = properties.CONTINENT;
  if (continent === 'Seven seas (open ocean)') {
    continent = SEVEN_SEAS_REGION[properties.ADM0_A3] ?? 'Africa';
  }
  if (!LAND_FALLBACK_IDS[continent]) throw new Error(`Unmapped land fallback continent: ${continent}`);
  if (!landFallbackPolygons.has(continent)) landFallbackPolygons.set(continent, []);
  landFallbackPolygons.get(continent).push(...asMulti(feature.geometry).coordinates);
}
const landFallbackGeometries = Object.fromEntries(
  [...landFallbackPolygons].map(([continent, polygons]) => [
    LAND_FALLBACK_IDS[continent],
    fromPolygons(polygons),
  ]),
);

const geometries = {
  'alaska-indigenous': alaska,
  'russian-america': alaska,
  'alaska-us-district': alaska,
  'alaska-territory': alaska,
  'alaska-state': alaska,
  'hawaii-indigenous': hawaii,
  'hawaii-kingdom': hawaii,
  'hawaii-republic': hawaii,
  'hawaii-territory': hawaii,
  'hawaii-state': hawaii,
  'england-1600': englandWales,
  'england-commonwealth': englandWales,
  'england-restoration': englandWales,
  'scotland-1600': scotland,
  'ireland-1600': irelandIsland,
  'great-britain-1707': greatBritain,
  'united-kingdom-1801': union([greatBritain, irelandIsland]),
  'united-kingdom-1922': union([greatBritain, northernIreland]),
  'irish-free-state': irelandRepublic,
  'ireland-1937': irelandRepublic,
  'france-1600': france,
  'spain-1600': spain,
  'portugal-1600': portugal,
  'dutch-republic': netherlands,
  'batavian-republic': netherlands,
  'kingdom-holland': netherlands,
  'netherlands-1813': netherlands,
  'sweden-1600': sweden,
  'denmark-norway': union([denmark, norway]),
  'denmark-1814': denmark,
  'prussia-1701': prussianMonarchyGeometry,
  'german-empire': germanEmpire,
  'germany-1919': germany1919,
  'west-germany': westGermany,
  'east-germany': eastGermany,
  'germany-1991': germany1991,
  'habsburg-monarchy': habsburg,
  'austrian-empire': habsburg,
  'austria-hungary': habsburg,
  'austria-1919': austria,
  'russian-tsardom': russia,
  'russian-empire': russia,
  'soviet-union': sovietCore,
  'russia-1991': russia,
  'ottoman-empire': ottoman,
  'turkey-1923': turkey,
  'poland-lithuania': polandLithuania,
  'british-india': britishIndia,
  'india-1947': india,
  'pakistan-1947': pakistan,
  'spanish-netherlands': lowCountriesSouth,
  'austrian-netherlands': lowCountriesSouth,
  'french-low-countries': lowCountriesSouth,
  'french-netherlands': netherlands,
  'united-netherlands': unitedNetherlands,
  'netherlands-1831': netherlands,
  'belgium-1831': lowCountriesSouth,
  'belgium-1839': country('BEL'),
  'luxembourg-1839': country('LUX'),
  'switzerland-1600': switzerland,
  'sweden-norway-1814': swedenNorway,
  'sweden-1905': sweden,
  'norway-1905': norway,
  'finland-sweden': finland,
  'finland-russian-1809': finland,
  'finland-1917': finland,
  'iceland-denmark': iceland,
  'iceland-1944': iceland,
  'greenland-denmark': greenland,
  'italian-states-1600': italy,
  'italian-republics-1797': italy,
  'italian-states-1815': italy,
  'kingdom-italy': italy,
  'italian-republic': italy,
  'holy-roman-empire': holyRomanEmpire,
  'german-confederation': germanConfederation,
  'russian-empire-western': russiaWestUnion,
  'russian-empire-imperial': russianEmpireImperial,
  'russian-sfsr': sovietCore,
  'baltic-states-1918': balticStates,
  'poland-1918': country('POL'),
  'poland-occupation': country('POL'),
  'poland-1945': country('POL'),
  'soviet-union-1940': sovietUnionFull,
  'post-soviet-states': postSovietStates,
  'ottoman-balkans-1600': ottomanBalkans1600,
  'greece-1830': country('GRC'),
  'ottoman-balkans-1830': ottomanBalkans1830,
  'bulgaria-1878': country('BGR'),
  'romania-1878': country('ROU'),
  'serbia-1878': country('SRB'),
  'montenegro-1878': country('MNE'),
  'ottoman-balkans-late': ottomanBalkansLate,
  'albania-1912': country('ALB'),
  'serbia-1912': serbiaAndMacedonia,
  'yugoslavia-1918': yugoslavia,
  'post-yugoslav-states': yugoslavia,
  'mexican-north-1821': mexicanNorth,
  'pacific-northwest-peoples': pacificNorthwest,
  'caribbean-colonies': caribbeanColonies,
  'central-america-1600': centralAmerica,
  ...landFallbackGeometries,
  'new-france': newFrance,
  'new-netherland': states(DUTCH_STATES),
  'british-colonies': states(BRITISH_LATE_STATES),
  'british-colonies-1607': states(BRITISH_EARLY_STATES),
  'indigenous-regions': indigenous,
  'new-spain': newSpain,
  'spanish-florida-early': florida,
  'british-florida': florida,
  'spanish-florida-late': florida,
  'mexico-1821': mexico,
  'british-north-america': canada,
  'canada-dominion': canada,
  'canada-1982': canada,
  'united-states-1776': US_1776,
  'united-states-1783': US_1783,
  'united-states-1803': US_1803,
  'united-states-1819': US_1819,
  'united-states-1848': US_1848,
  'union-states': UNION_GEOMETRY,
  'confederate-states': CONFEDERATE_GEOMETRY,
  'united-states-1865': US_1865,
  'england-in-union': england,
  'scotland-in-union': scotland,
  'wales-in-union': wales,
  'ireland-in-uk': irelandIsland,
  'northern-ireland-in-uk': northernIreland,
};

// 1649–1663 British colonies exclude Dutch NY/NJ/DE; add a separate early
// feature so the two layers never paint the same large area.
const earlyBritish = definitions.find((definition) => definition.id === 'british-colonies');
if (!earlyBritish) throw new Error('british-colonies definition missing');
const definitionsWithEarly = definitions.map((definition) =>
  definition.id === 'british-colonies'
    ? { ...definition, active_from: '1664-01-01' }
    : definition,
).concat({ ...earlyBritish, id: 'british-colonies-1607', active_from: '1607-01-01', active_to: '1663-12-31' });

// High-zoom internal detail: never an extra opaque fill, never a claim of a
// precise border. The outline layer shows these only from regional zoom up,
// while the parent Great Britain / United Kingdom polygon keeps the fill.
const internalDefinitions = [
  {
    id: 'england-in-union', name_zh: '英格兰', name_en: 'ENGLAND', polity_type: 'constituent',
    overview_zh: '1707年与大不列颠王国合并的英格兰，是王国人口、经济与政治重心，保留普通法与议会传统，首府伦敦。',
    active_from: '1707-01-01', active_to: null, parent_id: 'british-isles', label_importance: 4.6,
    min_zoom: 5.05, max_zoom: 10.5, source_url: 'https://en.wikipedia.org/wiki/England', source_status: 'seed',
  },
  {
    id: 'scotland-in-union', name_zh: '苏格兰', name_en: 'SCOTLAND', polity_type: 'constituent',
    overview_zh: '1707年与英格兰合并后的苏格兰，保持自身法律、教会与教育体系，首府爱丁堡，是联合王国北部重要组成部分。',
    active_from: '1707-01-01', active_to: null, parent_id: 'british-isles', label_importance: 4.35,
    min_zoom: 5.05, max_zoom: 10.5, source_url: 'https://en.wikipedia.org/wiki/Scotland', source_status: 'seed',
  },
  {
    id: 'wales-in-union', name_zh: '威尔士', name_en: 'WALES', polity_type: 'constituent',
    overview_zh: '1536年起与英格兰合并的威尔士，拥有独特语言文化，受英格兰法律与行政体系统治，首府加的夫。',
    active_from: '1707-01-01', active_to: null, parent_id: 'british-isles', label_importance: 3.9,
    min_zoom: 5.05, max_zoom: 10.5, source_url: 'https://en.wikipedia.org/wiki/Wales', source_status: 'seed',
  },
  {
    id: 'ireland-in-uk', name_zh: '爱尔兰', name_en: 'IRELAND', polity_type: 'constituent',
    overview_zh: '1801—1921年并入联合王国的爱尔兰，由伦敦威斯敏斯特直接治理，天主教解放与自治运动持续发展，1922年南部独立。',
    active_from: '1801-01-01', active_to: '1921-12-31', parent_id: 'british-isles', label_importance: 4.15,
    min_zoom: 5.05, max_zoom: 10.5, source_url: 'https://en.wikipedia.org/wiki/Ireland', source_status: 'seed',
  },
  {
    id: 'northern-ireland-in-uk', name_zh: '北爱尔兰', name_en: 'NORTHERN IRELAND', polity_type: 'constituent',
    overview_zh: '1922年爱尔兰自由邦成立后留在联合王国的北爱尔兰，以贝尔法斯特为首府，自治议会与统一派、民族派冲突长期交织。',
    active_from: '1922-01-01', active_to: null, parent_id: 'british-isles', label_importance: 3.7,
    min_zoom: 5.05, max_zoom: 10.5, source_url: 'https://en.wikipedia.org/wiki/Northern_Ireland', source_status: 'seed',
  },
];
const INTERNAL_IDS = new Set(internalDefinitions.map((definition) => definition.id));
const allDefinitions = definitionsWithEarly.concat(coverageDefinitions, internalDefinitions);

// At overview zoom these are the powers that must remain legible even when
// the whole Atlantic spans only a few hundred pixels. Their former low values
// were only safe because zoom filtering used to hide them entirely.
const LABEL_IMPORTANCE_BOOST = {
  'france-1600': 4.6,
  'spain-1600': 4.5,
  'portugal-1600': 3.95,
  'dutch-republic': 4.45,
  'batavian-republic': 4.35,
  'kingdom-holland': 4.35,
  'netherlands-1813': 4.35,
  'sweden-1600': 4.05,
  'denmark-norway': 4.05,
  'denmark-1814': 3.95,
  'prussia-1701': 4.4,
  'german-empire': 4.4,
  'germany-1919': 4.3,
  'west-germany': 4.2,
  'east-germany': 4.15,
  'germany-1991': 4.3,
  'habsburg-monarchy': 4.45,
  'austrian-empire': 4.4,
  'austria-hungary': 4.45,
  'austria-1919': 4.05,
  'russian-tsardom': 4.15,
  'russian-empire': 4.25,
  'soviet-union': 4.25,
  'russia-1991': 4.2,
  'ottoman-empire': 4.15,
  'turkey-1923': 4.0,
  'poland-lithuania': 4.15,
};

// ── Colour families: distinct low-saturation fills with same-family strokes.
const STYLES = {
  british: { fill: '#b8584e', stroke: '#ee9d8a', opacity: 0.27 },
  britishOverseas: { fill: '#7e9784', stroke: '#bfd5bd', opacity: 0.20 },
  french: { fill: '#42649d', stroke: '#99b5e0', opacity: 0.27 },
  spanish: { fill: '#ae873e', stroke: '#efd28b', opacity: 0.25 },
  dutch: { fill: '#c98748', stroke: '#f0c28c', opacity: 0.27 },
  portuguese: { fill: '#6f9a78', stroke: '#b7d9b7', opacity: 0.23 },
  swedish: { fill: '#4b8b9a', stroke: '#9dcbd5', opacity: 0.24 },
  danish: { fill: '#789eab', stroke: '#b9dce1', opacity: 0.22 },
  german: { fill: '#58798c', stroke: '#a9c3d3', opacity: 0.25 },
  austrian: { fill: '#c09a48', stroke: '#efd28e', opacity: 0.24 },
  russian: { fill: '#8d6273', stroke: '#d1a8b3', opacity: 0.22 },
  ottoman: { fill: '#4f9278', stroke: '#9bceb5', opacity: 0.23 },
  american: { fill: '#3e8184', stroke: '#8ec4c5', opacity: 0.26 },
  confederate: { fill: '#9e6b67', stroke: '#ddb1a7', opacity: 0.25 },
  polish: { fill: '#946c9c', stroke: '#d6b3e0', opacity: 0.25 },
  independent: { fill: '#8d9b77', stroke: '#c6d1ac', opacity: 0.20 },
  indigenous: { fill: '#8e8262', stroke: '#c8b991', opacity: 0.03 },
  pacificIndigenous: { fill: '#8e8262', stroke: '#c8b991', opacity: 0.16 },
  hawaiian: { fill: '#b17f68', stroke: '#e4bd9f', opacity: 0.30 },
  hawaiianRepublic: { fill: '#c09a58', stroke: '#e8d09a', opacity: 0.30 },
  italian: { fill: '#6f9078', stroke: '#b6d2b3', opacity: 0.24 },
  belgian: { fill: '#b19450', stroke: '#e3cd95', opacity: 0.24 },
  norwegian: { fill: '#6f8b91', stroke: '#b5ced2', opacity: 0.23 },
  centralEuropean: { fill: '#87768d', stroke: '#c6b7ce', opacity: 0.19 },
  baltic: { fill: '#788da1', stroke: '#bdcfde', opacity: 0.22 },
  balkan: { fill: '#927b72', stroke: '#d0b8a8', opacity: 0.22 },
  caribbean: { fill: '#ac8b68', stroke: '#e0c4a1', opacity: 0.20 },
};
const colorKey = (id) => {
  if (/^(england|scotland|great-britain|united-kingdom)/.test(id)) return 'british';
  if (id === 'wales-in-union' || id === 'ireland-in-uk' || id === 'northern-ireland-in-uk') return 'british';
  if (/^(ireland-1937|irish-free-state)/.test(id)) return 'independent';
  if (/^(ireland-1600|scotland|british-colonies|british-north-america|canada-|british-india)/.test(id)) return 'britishOverseas';
  if (id === 'new-france' || id === 'france-1600') return 'french';
  if (/^(new-spain|spanish-florida|new-spain|mexico-1821|spain-1600)/.test(id)) return 'spanish';
  if (/^(new-netherland|dutch-republic|batavian-republic|kingdom-holland|netherlands-1813)/.test(id)) return 'dutch';
  if (/^(portugal-1600)/.test(id)) return 'portuguese';
  if (/^(sweden-1600)/.test(id)) return 'swedish';
  if (/^(denmark-norway|denmark-1814)/.test(id)) return 'danish';
  if (/^(prussia-|german-empire|germany-|west-germany|east-germany)/.test(id)) return 'german';
  if (/^(habsburg-|austrian-|austria-hungary|austria-1919)/.test(id)) return 'austrian';
  if (/^(russian-|soviet-union|russia-1991)/.test(id)) return 'russian';
  if (/^(ottoman-empire|turkey-1923)/.test(id)) return 'ottoman';
  if (id === 'poland-lithuania') return 'polish';
  if (id === 'united-states-1865' || /^united-states-/.test(id) || id === 'union-states') return 'american';
  if (id === 'confederate-states') return 'confederate';
  if (/^(india-1947|pakistan-1947)/.test(id)) return 'independent';
  return 'indigenous';
};

const ringArea = (ring) => {
  let area = 0;
  for (let index = 0; index < ring.length - 1; index += 1) {
    area += ring[index][0] * ring[index + 1][1] - ring[index + 1][0] * ring[index][1];
  }
  return Math.abs(area / 2);
};
const polygonArea = (polygon) => Math.abs(ringArea(polygon[0])) - polygon.slice(1).reduce((sum, ring) => sum + ringArea(ring), 0);
const largestPolygon = (multi) => multi.coordinates.reduce((best, polygon) => (polygonArea(polygon) > polygonArea(best) ? polygon : best));
const pointInRing = (point, ring) => {
  let inside = false;
  const [x, y] = point;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const pointInPolygon = (point, polygon) =>
  pointInRing(point, polygon[0]) && !polygon.slice(1).some((hole) => pointInRing(point, hole));

const roundCoord = (value) => Math.round(value * 10000) / 10000;
function cleanGeometry(multi, { keepTiny = false } = {}) {
  const polygons = [];
  for (const polygon of multi.coordinates) {
    const rings = [];
    for (const ring of polygon) {
      const rounded = [];
      for (const [x, y] of ring) {
        const point = [roundCoord(x), roundCoord(y)];
        const previous = rounded[rounded.length - 1];
        if (previous && previous[0] === point[0] && previous[1] === point[1]) continue;
        rounded.push(point);
      }
      if (rounded.length < 4) continue;
      const first = rounded[0];
      const last = rounded[rounded.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) rounded.push([first[0], first[1]]);
      if (rounded.length >= 4) rings.push(rounded);
    }
    if (rings.length > 0) {
      const polygon2 = rings;
      if (keepTiny || polygonArea(polygon2) > 0.000002) polygons.push(polygon2);
    }
  }
  if (polygons.length === 0) throw new Error('Geometry disappeared after cleaning');
  return fromPolygons(polygons);
}

const ANCHOR_OVERRIDES = {
  'new-france': [-79.5, 46.2],
  'british-north-america': [-100, 55],
  'canada-dominion': [-100, 55],
  'canada-1982': [-100, 55],
  'new-spain': [-102, 24],
};

function labelCandidates(multi, override, extraAnchors = []) {
  const primaryPolygon = largestPolygon(multi);
  const bbox = bboxOfPolygon(primaryPolygon);
  const spanX = bbox[2] - bbox[0];
  const spanY = bbox[3] - bbox[1];
  const center = override ?? polylabel(primaryPolygon, Math.max(0.02, Math.max(spanX, spanY) / 80));
  if (
    override &&
    !multi.coordinates.some(
      (polygon) => pointInRing(center, polygon[0]) && !polygon.slice(1).some((hole) => pointInRing(center, hole)),
    )
  ) {
    throw new Error(`Label anchor override is outside geometry: ${override.join(',')}`);
  }
  const inAnyLand = (point) =>
    multi.coordinates.some(
      (polygon) => pointInRing(point, polygon[0]) && !polygon.slice(1).some((hole) => pointInRing(point, hole)),
    );
  const points = [[roundCoord(center[0]), roundCoord(center[1])]];
  const candidates = [];
  const GRID_STEPS = 33;
  for (let row = 1; row < GRID_STEPS; row += 1) {
    for (let col = 1; col < GRID_STEPS; col += 1) {
      const point = [bbox[0] + (spanX * col) / GRID_STEPS, bbox[1] + (spanY * row) / GRID_STEPS];
      if (pointInPolygon(point, primaryPolygon)) candidates.push(point);
    }
  }
  // Farthest-point sampling spreads alternates across the whole land shape
  // (e.g. Wales / Devon / East Anglia for England) instead of clustering them
  // around the crowded primary visual centre. Runtime still tries the primary
  // anchor first and then the nearest alternates.
  const chosen = [points[0]];
  // Real settlement/capital anchors from the bundled atlas places that fall
  // inside this polity. They let a local high-zoom viewport (e.g. England,
  // northern France, the Low Countries) keep a valid on-land name anchor
  // without relying solely on the macro centroid.
  for (const anchor of extraAnchors) {
    if (!inAnyLand(anchor)) continue;
    const rounded = [roundCoord(anchor[0]), roundCoord(anchor[1])];
    if (chosen.every((point) => Math.hypot(point[0] - rounded[0], point[1] - rounded[1]) > 0.06)) {
      chosen.push(rounded);
    }
  }
  while (chosen.length < 26 && candidates.length > 0) {
    let best = null;
    let bestDistance = -1;
    for (const candidate of candidates) {
      const distance = Math.min(
        ...chosen.map((point) => Math.hypot(point[0] - candidate[0], point[1] - candidate[1])),
      );
      if (distance > bestDistance) {
        best = candidate;
        bestDistance = distance;
      }
    }
    if (!best) break;
    chosen.push([roundCoord(best[0]), roundCoord(best[1])]);
  }
  // Also keep the far west/east/north/south interior samples. Narrow coastal
  // polities (e.g. New Netherland) need these to escape city-label collisions.
  if (candidates.length > 0) {
    for (const extremum of [
      candidates.reduce((best, point) => (point[0] < best[0] ? point : best)),
      candidates.reduce((best, point) => (point[0] > best[0] ? point : best)),
      candidates.reduce((best, point) => (point[1] < best[1] ? point : best)),
      candidates.reduce((best, point) => (point[1] > best[1] ? point : best)),
    ]) {
      const rounded = [roundCoord(extremum[0]), roundCoord(extremum[1])];
      if (chosen.every((point) => Math.hypot(point[0] - rounded[0], point[1] - rounded[1]) > 0.15)) {
        chosen.push(rounded);
      }
    }
  }
  chosen.sort((a, b) => Math.hypot(a[0] - center[0], a[1] - center[1]) - Math.hypot(b[0] - center[0], b[1] - center[1]));
  return chosen;
}

const features = allDefinitions.map((definition) => {
  const rawGeometry = geometries[definition.id];
  if (!rawGeometry) throw new Error(`No geometric source for ${definition.id}`);
  if (typeof definition.overview_zh !== 'string' || definition.overview_zh.trim().length === 0) {
    throw new Error(`Missing overview_zh in territory definition: ${definition.id}`);
  }
  const internal = INTERNAL_IDS.has(definition.id);
  const layerRole = definition.layer_role ?? (internal ? 'internal' : 'territory');
  const land = layerRole === 'land';
  const geometry = cleanGeometry(
    rawGeometry,
    land || definition.keep_tiny ? { keepTiny: true } : undefined,
  );
  const style = land
    ? { fill: definition.fill_color, stroke: definition.stroke_color, opacity: definition.fill_opacity }
    : definition.color_key
      ? STYLES[definition.color_key]
      : STYLES[colorKey(definition.id)];
  if (!style) throw new Error(`Unknown style/color key for ${definition.id}`);
  const candidates = definition.no_label
    ? []
    : labelCandidates(geometry, ANCHOR_OVERRIDES[definition.id], land ? [] : PLACE_ANCHORS);
  const labelPoint = candidates[0];
  return {
    type: 'Feature',
    properties: {
      id: definition.id,
      name_zh: definition.name_zh,
      name_en: definition.name_en,
      ...(definition.detail_name_en
        ? {
            detail_name_en: definition.detail_name_en,
            detail_name_zh: definition.detail_name_zh ?? definition.name_zh,
            detail_min_zoom: definition.detail_min_zoom ?? 5.3,
          }
        : {}),
      polity_type: definition.polity_type,
      overview_zh: definition.overview_zh,
      active_from: definition.active_from,
      active_to: definition.active_to,
      parent_id: definition.parent_id,
      layer_role: layerRole,
      fill_color: style.fill,
      fill_opacity: land ? definition.fill_opacity : internal ? 0 : style.opacity,
      stroke_color: style.stroke,
      stroke_opacity: land
        ? definition.stroke_opacity ?? 0
        : internal
          ? 0.34
          : definition.id === 'indigenous-regions'
            ? 0.10
            : 0.48,
      label_importance: land
        ? definition.label_importance
        : ['ireland-1600', 'irish-free-state', 'ireland-1937'].includes(definition.id)
          ? 5.2
          : internal
            ? definition.label_importance
            : LABEL_IMPORTANCE_BOOST[definition.id] ?? definition.label_importance,
      // min_zoom/max_zoom now govern *label density* only. Polygon rendering is
      // never discarded by zoom; see selectActiveTerritories in historicalMap.
      min_zoom: internal ? definition.min_zoom : land ? definition.min_zoom ?? 1.2 : 1.2,
      max_zoom: internal ? definition.max_zoom : 12.0,
      ...(definition.island_markers
        ? { island_markers: definition.island_markers }
        : {}),
      ...(definition.label_offset
        ? { label_offset: definition.label_offset }
        : {}),
      source_url: definition.source_url,
      source_status: definition.source_status,
      ...(labelPoint
        ? {
            label_lng: labelPoint[0],
            label_lat: labelPoint[1],
            label_candidates: candidates,
          }
        : {}),
    },
    geometry,
  };
});

export const territories = {
  type: 'FeatureCollection',
  name: 'anglo_american_historical_territories_refined_seed',
  features,
};
