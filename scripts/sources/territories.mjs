/**
 * Hand-authored, strongly simplified historical territories for the offline
 * atlas. Shapes are schematic teaching aids, not surveyed borders. Every
 * feature is seed data with a public source hint; no network is needed to draw.
 */

const COLORS = {
  british: { fill: '#b27d70', stroke: '#e0b39f' },
  britishOverseas: { fill: '#879b8e', stroke: '#bdd0bd' },
  french: { fill: '#7089a4', stroke: '#afc4d8' },
  spanish: { fill: '#b19461', stroke: '#dfc793' },
  dutch: { fill: '#b1845c', stroke: '#dfbb91' },
  portuguese: { fill: '#7f9b78', stroke: '#b5ceb0' },
  swedish: { fill: '#8495a9', stroke: '#b8c8da' },
  danish: { fill: '#8c9ba0', stroke: '#bfd0d1' },
  german: { fill: '#8e899b', stroke: '#c0b9ca' },
  austrian: { fill: '#a18f75', stroke: '#d5c4a7' },
  russian: { fill: '#957882', stroke: '#cdb1b7' },
  ottoman: { fill: '#8b967a', stroke: '#bcc7a8' },
  american: { fill: '#608f91', stroke: '#a9cdd0' },
  confederate: { fill: '#9d7c7d', stroke: '#d3b0ae' },
  indigenous: { fill: '#a28e6e', stroke: '#d7c5a4' },
  southAsia: { fill: '#95926f', stroke: '#cfc99e' },
};

function ring(points) {
  const first = points[0];
  const last = points[points.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) return points;
  return [...points, first];
}

function properties(id, meta) {
  const color = COLORS[meta.color];
  return {
    id,
    name_zh: meta.zh,
    name_en: meta.en,
    polity_type: meta.type,
    active_from: meta.from,
    active_to: meta.to,
    parent_id: meta.parent ?? null,
    fill_color: color.fill,
    fill_opacity: meta.opacity ?? 0.11,
    stroke_color: color.stroke,
    label_importance: meta.importance ?? 3,
    min_zoom: meta.minZoom ?? 2.8,
    max_zoom: meta.maxZoom ?? 12,
    source_url: `https://en.wikipedia.org/wiki/${meta.source}`,
    source_status: 'seed',
    label_lng: meta.label[0],
    label_lat: meta.label[1],
  };
}

function polygon(id, meta, points) {
  return {
    type: 'Feature',
    properties: properties(id, meta),
    geometry: { type: 'Polygon', coordinates: [ring(points)] },
  };
}

function multipolygon(id, meta, polygons) {
  return {
    type: 'Feature',
    properties: properties(id, meta),
    geometry: { type: 'MultiPolygon', coordinates: polygons.map((points) => [ring(points)]) },
  };
}

const GB = [
  [-5.7, 50.0], [-5.2, 51.9], [-4.8, 53.4], [-3.2, 54.9], [-1.6, 55.2],
  [-1.4, 54.2], [0.3, 52.9], [1.7, 52.2], [1.6, 51.1], [0.9, 50.8],
  [-1.0, 50.7], [-2.0, 50.2], [-3.5, 50.1], [-4.5, 50.0],
];
const SCOTLAND = [
  [-7.6, 55.0], [-8.4, 57.0], [-7.0, 58.4], [-5.0, 58.8], [-3.0, 58.6],
  [-1.7, 57.5], [-1.2, 56.0], [-2.0, 55.0], [-3.2, 54.7], [-5.0, 54.8],
];
const ISLAND_BRITAIN = [
  [-5.7, 50.0], [-5.2, 51.9], [-4.8, 53.4], [-7.6, 55.0], [-8.4, 57.0],
  [-7.0, 58.4], [-5.0, 58.8], [-3.0, 58.6], [-1.7, 57.5], [-1.2, 56.0],
  [-1.4, 54.2], [0.3, 52.9], [1.7, 52.2], [1.6, 51.1], [0.9, 50.8],
  [-1.0, 50.7], [-2.0, 50.2], [-3.5, 50.1], [-4.5, 50.0],
];
const IRELAND = [
  [-10.6, 51.5], [-10.4, 54.0], [-9.4, 55.2], [-7.0, 55.3], [-5.8, 54.4],
  [-5.4, 52.2], [-6.4, 51.4], [-8.4, 51.4],
];
const NORTHERN_IRELAND = [
  [-8.2, 54.1], [-7.2, 55.2], [-5.7, 54.9], [-5.6, 54.1], [-7.2, 54.0],
];
const IRELAND_SOUTH = [
  [-10.5, 51.6], [-10.3, 53.8], [-9.1, 54.9], [-7.8, 54.9], [-6.6, 54.2],
  [-6.4, 52.2], [-7.5, 51.6], [-9.1, 51.5],
];
const FRANCE = [
  [-5.1, 43.2], [-2.0, 43.3], [-1.0, 46.0], [1.3, 48.7], [2.5, 51.0],
  [5.8, 50.3], [7.9, 49.0], [8.0, 44.0], [3.0, 42.4], [-1.5, 43.0],
];
const SPAIN = [
  [-9.3, 36.0], [-9.3, 43.0], [-1.8, 43.6], [3.2, 42.4], [3.0, 38.0],
  [-0.2, 36.0], [-5.5, 36.0],
];
const PORTUGAL = [
  [-9.6, 36.8], [-9.6, 42.0], [-6.2, 42.1], [-6.1, 39.0], [-7.2, 37.0],
];
const NETHERLANDS = [
  [3.2, 50.8], [3.5, 53.6], [5.1, 53.5], [7.2, 53.4], [7.0, 51.9],
  [5.9, 50.8], [4.5, 50.7],
];
const SWEDEN = [
  [11.0, 55.4], [12.4, 57.5], [11.6, 60.0], [12.2, 63.0], [15.0, 67.0],
  [20.0, 69.0], [24.0, 68.6], [23.5, 65.0], [21.0, 61.0], [18.0, 58.0],
  [16.0, 56.0], [14.0, 55.3],
];
const DENMARK = [[8.0, 54.8], [9.6, 57.8], [12.7, 56.1], [12.6, 54.8], [10.0, 54.6]];
const NORWAY = [[5.0, 58.0], [5.1, 61.5], [10.0, 64.0], [15.0, 68.5], [20.0, 70.0], [25.0, 70.0], [21.0, 66.0], [15.0, 63.0], [11.0, 59.0]];
const PRUSSIA = [
  [5.8, 50.0], [6.5, 53.7], [10.0, 54.8], [14.0, 54.6], [18.5, 54.4],
  [22.5, 55.0], [22.5, 52.0], [19.0, 50.4], [15.0, 50.2], [11.0, 50.3],
];
const GERMANY = [
  [5.8, 47.3], [6.2, 51.0], [7.2, 53.8], [9.5, 54.8], [14.0, 54.6],
  [18.5, 54.4], [22.5, 54.0], [22.5, 50.4], [18.0, 48.8], [13.0, 47.5],
  [9.0, 47.5],
];
const AUSTRIA_HUNGARY = [
  [9.5, 45.5], [10.0, 49.0], [13.0, 51.0], [18.0, 50.8], [24.8, 48.5],
  [25.5, 45.0], [21.0, 42.5], [16.0, 42.2], [12.0, 44.0],
];
const AUSTRIA = [[9.5, 46.5], [10.0, 48.8], [14.0, 48.8], [17.0, 48.0], [16.5, 46.4], [12.5, 46.5]];
const RUSSIA = [
  [20.0, 46.0], [28.0, 42.0], [45.0, 40.0], [60.0, 44.0], [90.0, 50.0],
  [135.0, 50.0], [170.0, 60.0], [170.0, 72.0], [100.0, 78.0], [30.0, 70.0],
  [20.0, 60.0],
];
const OTTOMAN = [
  [16.0, 32.0], [19.5, 39.0], [27.0, 42.0], [37.0, 41.0], [46.0, 38.0],
  [48.0, 30.0], [45.0, 20.0], [40.0, 14.0], [29.0, 13.0], [22.0, 18.0],
  [18.0, 25.0],
];
const TURKEY = [
  [25.5, 36.0], [26.5, 41.5], [31.0, 42.2], [38.0, 41.2], [44.8, 40.5],
  [44.0, 37.0], [36.0, 35.5], [30.0, 35.8],
];
const POLAND_LITHUANIA = [
  [14.0, 49.0], [15.5, 54.0], [19.0, 57.0], [26.0, 57.0], [33.0, 55.0],
  [33.0, 50.0], [28.0, 48.0], [22.0, 48.5], [17.0, 48.4],
];
const SOUTH_ASIA = [
  [61.0, 25.0], [62.0, 29.0], [72.0, 35.0], [77.0, 35.0], [80.0, 30.0],
  [84.0, 28.0], [89.0, 26.0], [92.0, 28.0], [97.0, 27.0], [97.0, 22.0],
  [92.0, 22.0], [89.0, 21.0], [85.0, 20.0], [82.0, 17.0], [80.0, 13.0],
  [78.0, 8.0], [73.0, 8.0], [70.0, 16.0], [68.0, 22.0], [66.0, 25.0],
];
const INDIA_POLYGON = [
  [68.0, 24.0], [72.0, 32.0], [77.0, 35.0], [80.0, 30.0], [84.0, 28.0],
  [89.0, 26.0], [92.0, 28.0], [97.0, 27.0], [97.0, 22.0], [92.0, 22.0],
  [89.0, 21.0], [85.0, 20.0], [82.0, 17.0], [80.0, 13.0], [78.0, 8.0],
  [73.0, 8.0], [70.0, 16.0],
];
const PAKISTAN_POLYGON = [
  [61.0, 25.0], [62.0, 29.0], [72.0, 35.0], [77.0, 35.0], [75.0, 32.0],
  [74.0, 29.0], [70.0, 24.0], [68.0, 23.0], [66.0, 25.0],
];

const NEW_FRANCE = [
  [-93.0, 30.0], [-92.0, 37.0], [-90.0, 43.0], [-84.0, 48.0], [-71.0, 51.0],
  [-61.0, 52.0], [-58.0, 48.0], [-67.0, 45.0], [-78.0, 44.0], [-82.0, 40.0],
  [-89.0, 36.0], [-94.0, 30.0],
];
const NEW_NETHERLAND = [
  [-75.6, 39.2], [-74.7, 42.4], [-72.9, 43.2], [-71.8, 42.0], [-73.0, 40.3],
  [-74.5, 38.9],
];
const BRITISH_COLONIES = [
  [-84.0, 30.5], [-83.0, 35.0], [-82.0, 41.0], [-78.0, 44.5], [-70.0, 46.0],
  [-67.0, 44.0], [-70.0, 41.0], [-73.5, 40.5], [-75.5, 37.0], [-80.5, 32.0],
  [-82.0, 30.0],
];
const INDIGENOUS = [
  [-113.0, 24.0], [-114.0, 42.0], [-105.0, 50.0], [-91.0, 51.0], [-83.0, 44.0],
  [-86.0, 33.0], [-95.0, 28.0], [-105.0, 27.0],
];
const NEW_SPAIN = [
  [-117.0, 25.0], [-110.0, 32.0], [-104.0, 37.0], [-96.0, 31.0], [-88.0, 30.0],
  [-82.0, 26.0], [-80.0, 20.0], [-92.0, 14.0], [-105.0, 15.0],
];
const FLORIDA = [
  [-87.6, 29.5], [-85.2, 31.5], [-81.5, 31.2], [-80.0, 25.4], [-82.0, 24.5],
  [-85.0, 29.0],
];
const MEXICO = [
  [-118.0, 32.0], [-105.0, 31.0], [-97.0, 26.0], [-90.0, 21.0], [-87.0, 18.0],
  [-93.0, 15.0], [-106.0, 16.0], [-117.0, 24.0],
];
const BRITISH_NORTH_AMERICA = [
  [-141.0, 49.0], [-141.0, 60.0], [-110.0, 65.0], [-95.0, 62.0], [-78.0, 55.0],
  [-63.0, 51.0], [-53.0, 47.0], [-66.0, 44.0], [-79.0, 45.0], [-94.0, 49.0],
  [-123.0, 49.0],
];
const CANADA = [
  [-141.0, 49.0], [-141.0, 60.0], [-110.0, 65.0], [-95.0, 62.0], [-78.0, 55.0],
  [-63.0, 51.0], [-53.0, 47.0], [-66.0, 44.0], [-79.0, 45.0], [-94.0, 49.0],
  [-123.0, 49.0],
];
const US_1776 = [
  [-84.5, 30.0], [-84.5, 36.0], [-82.0, 41.5], [-78.0, 43.5], [-72.0, 43.8],
  [-69.0, 45.0], [-67.0, 44.0], [-70.5, 41.0], [-73.5, 40.2], [-75.5, 37.0],
  [-80.5, 32.0], [-81.5, 30.0],
];
const US_1783 = [
  [-92.0, 30.0], [-93.0, 41.0], [-86.0, 45.5], [-76.0, 45.0], [-69.0, 45.0],
  [-70.0, 40.5], [-76.0, 37.0], [-81.0, 31.0], [-89.0, 30.0],
];
const US_1803 = [
  [-104.0, 31.0], [-104.0, 49.0], [-95.0, 49.0], [-90.0, 47.0], [-84.0, 45.0],
  [-76.0, 45.0], [-70.0, 45.0], [-70.0, 41.0], [-75.0, 37.0], [-82.0, 30.0],
  [-89.0, 29.0], [-96.0, 29.0], [-100.0, 30.0],
];
const US_1819 = [
  [-104.0, 31.0], [-104.0, 49.0], [-90.0, 48.0], [-82.0, 45.0], [-70.0, 45.0],
  [-70.0, 41.0], [-80.0, 30.5], [-81.0, 25.5], [-84.0, 29.0], [-88.0, 30.0],
  [-97.0, 26.0], [-103.0, 29.0],
];
const US_CONTIGUOUS = [
  [-124.8, 49.0], [-95.0, 49.0], [-90.0, 48.0], [-82.5, 45.0], [-80.0, 41.0],
  [-75.0, 35.0], [-81.0, 25.0], [-88.0, 30.0], [-97.0, 26.0], [-106.0, 31.0],
  [-117.0, 32.0], [-124.0, 41.0],
];
const UNION_STATES = [
  [-124.0, 49.0], [-104.0, 49.0], [-96.0, 49.0], [-89.0, 45.0], [-83.0, 42.0],
  [-80.0, 40.0], [-75.0, 39.0], [-75.0, 35.0], [-82.0, 33.0], [-94.0, 30.0],
  [-104.0, 31.0], [-117.0, 32.0], [-124.0, 42.0],
];
const CONFEDERATE_STATES = [
  [-95.0, 30.0], [-82.0, 31.0], [-80.0, 33.0], [-75.0, 36.0], [-76.0, 39.0],
  [-82.0, 37.0], [-90.0, 34.0], [-94.0, 32.0],
];

export const territories = {
  type: 'FeatureCollection',
  name: 'anglo_american_historical_territories_seed',
  features: [
    polygon('england-1600', { zh: '英格兰王国', en: 'ENGLAND', type: 'kingdom', from: '1600-01-01', to: '1648-12-31', parent: 'british-isles', color: 'british', importance: 5, minZoom: 1.3, label: [-16.5, 50.55], source: 'Kingdom_of_England' }, GB),
    polygon('england-commonwealth', { zh: '英格兰联邦', en: 'ENGLAND', type: 'commonwealth', from: '1649-01-01', to: '1659-12-31', parent: 'british-isles', color: 'british', importance: 5, minZoom: 1.3, label: [-16.5, 50.55], source: 'Commonwealth_of_England' }, GB),
    polygon('england-restoration', { zh: '英格兰王国', en: 'ENGLAND', type: 'kingdom', from: '1660-01-01', to: '1706-12-31', parent: 'british-isles', color: 'british', importance: 5, minZoom: 1.3, label: [-16.5, 50.55], source: 'Kingdom_of_England' }, GB),
    polygon('scotland-1600', { zh: '苏格兰王国', en: 'SCOTLAND', type: 'kingdom', from: '1600-01-01', to: '1706-12-31', parent: 'british-isles', color: 'british', importance: 5, minZoom: 1.3, label: [-10.4, 57.7], source: 'Kingdom_of_Scotland' }, SCOTLAND),
    polygon('ireland-1600', { zh: '爱尔兰王国', en: 'IRELAND', type: 'kingdom', from: '1600-01-01', to: '1800-12-31', parent: 'british-isles', color: 'british', importance: 4, minZoom: 1.3, label: [-15.8, 53.5], source: 'Kingdom_of_Ireland' }, IRELAND),
    polygon('great-britain-1707', { zh: '大不列颠王国', en: 'GREAT BRITAIN', type: 'kingdom', from: '1707-01-01', to: '1800-12-31', parent: 'british-isles', color: 'british', importance: 5, minZoom: 1.3, label: [-12.5, 50.2], source: 'Kingdom_of_Great_Britain' }, ISLAND_BRITAIN),
    multipolygon('united-kingdom-1801', { zh: '联合王国', en: 'UNITED KINGDOM', type: 'kingdom', from: '1801-01-01', to: '1921-12-31', parent: 'british-isles', color: 'british', importance: 5, minZoom: 1.3, label: [-13.2, 50.0], source: 'United_Kingdom_of_Great_Britain_and_Ireland' }, [ISLAND_BRITAIN, IRELAND]),
    multipolygon('united-kingdom-1922', { zh: '联合王国', en: 'UNITED KINGDOM', type: 'kingdom', from: '1922-01-01', to: '2025-12-31', parent: 'british-isles', color: 'british', importance: 5, minZoom: 1.3, label: [-13.2, 50.0], source: 'United_Kingdom_of_Great_Britain_and_Northern_Ireland' }, [ISLAND_BRITAIN, NORTHERN_IRELAND]),
    polygon('irish-free-state', { zh: '爱尔兰自由邦', en: 'IRISH FREE STATE', type: 'dominion', from: '1922-01-01', to: '1936-12-31', parent: null, color: 'portuguese', importance: 3.5, minZoom: 1.8, label: [-13.0, 52.8], source: 'Irish_Free_State' }, IRELAND_SOUTH),
    polygon('ireland-1937', { zh: '爱尔兰', en: 'IRELAND', type: 'republic', from: '1937-01-01', to: '2025-12-31', parent: null, color: 'portuguese', importance: 3.5, minZoom: 1.8, label: [-11.0, 52.8], source: 'Republic_of_Ireland' }, IRELAND_SOUTH),

    polygon('france-1600', { zh: '法国', en: 'FRANCE', type: 'kingdom', from: '1600-01-01', to: '2025-12-31', parent: null, color: 'french', importance: 3.3, minZoom: 2.9, label: [2.1, 46.8], source: 'France' }, FRANCE),
    polygon('spain-1600', { zh: '西班牙', en: 'SPAIN', type: 'kingdom', from: '1600-01-01', to: '2025-12-31', parent: null, color: 'spanish', importance: 3.2, minZoom: 2.9, label: [-3.6, 39.6], source: 'Spanish_Empire' }, SPAIN),
    polygon('portugal-1600', { zh: '葡萄牙', en: 'PORTUGAL', type: 'kingdom', from: '1600-01-01', to: '2025-12-31', parent: null, color: 'portuguese', importance: 2.2, minZoom: 3.2, label: [-8.0, 39.6], source: 'Portugal' }, PORTUGAL),
    polygon('dutch-republic', { zh: '荷兰共和国', en: 'DUTCH REPUBLIC', type: 'republic', from: '1600-01-01', to: '1794-12-31', parent: null, color: 'dutch', importance: 3.2, minZoom: 3.0, label: [5.4, 52.4], source: 'Dutch_Republic' }, NETHERLANDS),
    polygon('batavian-republic', { zh: '巴达维亚共和国', en: 'BATAVIAN REPUBLIC', type: 'republic', from: '1795-01-01', to: '1805-12-31', parent: null, color: 'dutch', importance: 2.4, minZoom: 3.0, label: [5.4, 52.4], source: 'Batavian_Republic' }, NETHERLANDS),
    polygon('kingdom-holland', { zh: '荷兰王国', en: 'KINGDOM OF HOLLAND', type: 'kingdom', from: '1806-01-01', to: '1810-12-31', parent: null, color: 'dutch', importance: 2.2, minZoom: 3.0, label: [5.4, 52.4], source: 'Kingdom_of_Holland' }, NETHERLANDS),
    polygon('netherlands-1813', { zh: '荷兰', en: 'NETHERLANDS', type: 'kingdom', from: '1813-01-01', to: '2025-12-31', parent: null, color: 'dutch', importance: 2.4, minZoom: 3.0, label: [5.4, 52.4], source: 'Netherlands' }, NETHERLANDS),
    polygon('sweden-1600', { zh: '瑞典', en: 'SWEDEN', type: 'kingdom', from: '1600-01-01', to: '2025-12-31', parent: null, color: 'swedish', importance: 2.3, minZoom: 3.0, label: [15.5, 63.0], source: 'Swedish_Empire' }, SWEDEN),
    multipolygon('denmark-norway', { zh: '丹麦-挪威', en: 'DENMARK–NORWAY', type: 'union', from: '1600-01-01', to: '1813-12-31', parent: null, color: 'danish', importance: 2.3, minZoom: 3.0, label: [8.5, 63.0], source: 'Denmark–Norway' }, [DENMARK, NORWAY]),
    polygon('denmark-1814', { zh: '丹麦', en: 'DENMARK', type: 'kingdom', from: '1814-01-01', to: '2025-12-31', parent: null, color: 'danish', importance: 1.8, minZoom: 3.4, label: [9.4, 56.0], source: 'Denmark' }, DENMARK),
    polygon('prussia-1701', { zh: '普鲁士', en: 'PRUSSIA', type: 'kingdom', from: '1701-01-01', to: '1870-12-31', parent: null, color: 'german', importance: 2.8, minZoom: 3.0, label: [14.2, 52.6], source: 'Kingdom_of_Prussia' }, PRUSSIA),
    polygon('german-empire', { zh: '德意志帝国', en: 'GERMAN EMPIRE', type: 'empire', from: '1871-01-01', to: '1918-12-31', parent: null, color: 'german', importance: 3.2, minZoom: 2.9, label: [10.5, 51.0], source: 'German_Empire' }, GERMANY),
    polygon('germany-1919', { zh: '德国', en: 'GERMANY', type: 'republic', from: '1919-01-01', to: '1948-12-31', parent: null, color: 'german', importance: 3.2, minZoom: 2.9, label: [10.5, 51.0], source: 'Weimar_Republic' }, GERMANY),
    polygon('west-germany', { zh: '西德', en: 'WEST GERMANY', type: 'republic', from: '1949-01-01', to: '1990-12-31', parent: 'divided-germany', color: 'german', importance: 2.5, minZoom: 3.1, label: [8.6, 50.8], source: 'West_Germany' }, [[5.8, 47.5], [6.4, 53.8], [10.2, 54.6], [13.2, 52.0], [13.0, 48.7], [9.5, 47.5]]),
    polygon('east-germany', { zh: '东德', en: 'EAST GERMANY', type: 'republic', from: '1949-01-01', to: '1990-12-31', parent: 'divided-germany', color: 'german', importance: 2.4, minZoom: 3.1, label: [13.2, 51.8], source: 'East_Germany' }, [[10.3, 50.2], [10.5, 54.0], [14.2, 54.4], [15.0, 51.0], [13.5, 50.1]]),
    polygon('germany-1991', { zh: '德国', en: 'GERMANY', type: 'republic', from: '1991-01-01', to: '2025-12-31', parent: null, color: 'german', importance: 3.2, minZoom: 2.9, label: [10.5, 51.0], source: 'Germany' }, GERMANY),
    polygon('habsburg-monarchy', { zh: '哈布斯堡君主国', en: 'HABSBURG MONARCHY', type: 'empire', from: '1600-01-01', to: '1805-12-31', parent: null, color: 'austrian', importance: 2.6, minZoom: 3.0, label: [17.0, 47.6], source: 'Habsburg_monarchy' }, AUSTRIA_HUNGARY),
    polygon('austrian-empire', { zh: '奥地利帝国', en: 'AUSTRIAN EMPIRE', type: 'empire', from: '1806-01-01', to: '1866-12-31', parent: null, color: 'austrian', importance: 2.8, minZoom: 3.0, label: [17.0, 47.6], source: 'Austrian_Empire' }, AUSTRIA_HUNGARY),
    polygon('austria-hungary', { zh: '奥匈帝国', en: 'AUSTRIA-HUNGARY', type: 'empire', from: '1867-01-01', to: '1918-12-31', parent: null, color: 'austrian', importance: 3.0, minZoom: 2.9, label: [17.0, 47.6], source: 'Austria-Hungary' }, AUSTRIA_HUNGARY),
    polygon('austria-1919', { zh: '奥地利', en: 'AUSTRIA', type: 'republic', from: '1919-01-01', to: '2025-12-31', parent: null, color: 'austrian', importance: 2.2, minZoom: 3.2, label: [14.0, 47.7], source: 'Austria' }, AUSTRIA),
    polygon('russian-tsardom', { zh: '俄罗斯沙皇国', en: 'TSARDOM OF RUSSIA', type: 'tsardom', from: '1600-01-01', to: '1720-12-31', parent: null, color: 'russian', importance: 2.8, minZoom: 3.0, label: [55.0, 59.0], source: 'Tsardom_of_Russia' }, RUSSIA),
    polygon('russian-empire', { zh: '俄罗斯帝国', en: 'RUSSIAN EMPIRE', type: 'empire', from: '1721-01-01', to: '1916-12-31', parent: null, color: 'russian', importance: 3.1, minZoom: 2.9, label: [55.0, 59.0], source: 'Russian_Empire' }, RUSSIA),
    polygon('soviet-union', { zh: '苏联', en: 'SOVIET UNION', type: 'federation', from: '1922-01-01', to: '1990-12-31', parent: null, color: 'russian', importance: 3.6, minZoom: 2.6, label: [55.0, 59.0], source: 'Soviet_Union' }, RUSSIA),
    polygon('russia-1991', { zh: '俄罗斯', en: 'RUSSIA', type: 'federation', from: '1991-01-01', to: '2025-12-31', parent: null, color: 'russian', importance: 3.5, minZoom: 2.6, label: [55.0, 59.0], source: 'Russia' }, RUSSIA),
    polygon('ottoman-empire', { zh: '奥斯曼帝国', en: 'OTTOMAN EMPIRE', type: 'empire', from: '1600-01-01', to: '1922-12-31', parent: null, color: 'ottoman', importance: 2.8, minZoom: 3.0, label: [34.0, 33.0], source: 'Ottoman_Empire' }, OTTOMAN),
    polygon('turkey-1923', { zh: '土耳其', en: 'TURKEY', type: 'republic', from: '1923-01-01', to: '2025-12-31', parent: null, color: 'ottoman', importance: 2.4, minZoom: 3.2, label: [34.0, 38.5], source: 'Turkey' }, TURKEY),
    polygon('poland-lithuania', { zh: '波兰-立陶宛联邦', en: 'POLAND–LITHUANIA', type: 'commonwealth', from: '1600-01-01', to: '1794-12-31', parent: null, color: 'austrian', importance: 2.0, minZoom: 3.3, label: [22.0, 52.7], source: 'Polish–Lithuanian_Commonwealth' }, POLAND_LITHUANIA),
    polygon('british-india', { zh: '英属印度', en: 'BRITISH INDIA', type: 'colonial', from: '1600-01-01', to: '1946-12-31', parent: 'british-isles', color: 'britishOverseas', importance: 1.8, minZoom: 3.2, label: [78.0, 22.0], source: 'British_Raj' }, SOUTH_ASIA),
    polygon('india-1947', { zh: '印度', en: 'INDIA', type: 'republic', from: '1947-01-01', to: '2025-12-31', parent: null, color: 'southAsia', importance: 1.8, minZoom: 3.2, label: [78.0, 22.0], source: 'India' }, INDIA_POLYGON),
    polygon('pakistan-1947', { zh: '巴基斯坦', en: 'PAKISTAN', type: 'republic', from: '1947-01-01', to: '2025-12-31', parent: null, color: 'southAsia', importance: 1.5, minZoom: 3.4, label: [68.0, 30.0], source: 'Pakistan' }, PAKISTAN_POLYGON),

    polygon('new-france', { zh: '新法兰西', en: 'NEW FRANCE', type: 'colonial', from: '1600-01-01', to: '1762-12-31', parent: 'france-1600', color: 'french', importance: 4.5, minZoom: 1.7, label: [-77.0, 48.2], source: 'New_France' }, NEW_FRANCE),
    polygon('new-netherland', { zh: '新尼德兰', en: 'NEW NETHERLAND', type: 'colonial', from: '1614-01-01', to: '1663-12-31', parent: 'dutch-republic', color: 'dutch', importance: 4.2, minZoom: 1.7, label: [-86.0, 41.0], source: 'New_Netherland' }, NEW_NETHERLAND),
    polygon('british-colonies', { zh: '英属北美殖民地', en: 'BRITISH COLONIES', type: 'colonial', from: '1607-01-01', to: '1775-12-31', parent: 'british-isles', color: 'britishOverseas', importance: 4.5, minZoom: 1.7, label: [-80.0, 33.7], source: 'Thirteen_Colonies' }, BRITISH_COLONIES),
    polygon('indigenous-regions', { zh: '原住民区域（示意）', en: 'INDIGENOUS PEOPLES', type: 'indigenous', from: '1600-01-01', to: '2025-12-31', parent: null, color: 'indigenous', importance: 3.8, minZoom: 1.8, label: [-101.0, 46.5], source: 'Native_Americans_in_the_United_States' }, INDIGENOUS),
    polygon('new-spain', { zh: '新西班牙', en: 'NEW SPAIN', type: 'colonial', from: '1600-01-01', to: '1820-12-31', parent: 'spain-1600', color: 'spanish', importance: 4.2, minZoom: 1.8, label: [-105.0, 25.6], source: 'New_Spain' }, NEW_SPAIN),
    polygon('spanish-florida-early', { zh: '西属佛罗里达', en: 'SPANISH FLORIDA', type: 'colonial', from: '1600-01-01', to: '1762-12-31', parent: 'new-spain', color: 'spanish', importance: 3.2, minZoom: 2.2, label: [-83.0, 29.0], source: 'Spanish_Florida' }, FLORIDA),
    polygon('british-florida', { zh: '英属佛罗里达', en: 'BRITISH FLORIDA', type: 'colonial', from: '1763-01-01', to: '1782-12-31', parent: 'british-isles', color: 'britishOverseas', importance: 2.9, minZoom: 2.2, label: [-83.0, 29.0], source: 'British_West_Florida' }, FLORIDA),
    polygon('spanish-florida-late', { zh: '西属佛罗里达', en: 'SPANISH FLORIDA', type: 'colonial', from: '1783-01-01', to: '1820-12-31', parent: 'new-spain', color: 'spanish', importance: 2.9, minZoom: 2.2, label: [-83.0, 29.0], source: 'Spanish_Florida' }, FLORIDA),
    polygon('mexico-1821', { zh: '墨西哥', en: 'MEXICO', type: 'republic', from: '1821-01-01', to: '2025-12-31', parent: null, color: 'spanish', importance: 3.5, minZoom: 2.1, label: [-104.0, 24.0], source: 'Mexico' }, MEXICO),
    polygon('british-north-america', { zh: '英属北美', en: 'BRITISH NORTH AMERICA', type: 'colonial', from: '1763-01-01', to: '1866-12-31', parent: 'british-isles', color: 'britishOverseas', importance: 4.1, minZoom: 1.8, label: [-83.0, 54.0], source: 'British_North_America' }, BRITISH_NORTH_AMERICA),
    polygon('canada-dominion', { zh: '加拿大自治领', en: 'DOMINION OF CANADA', type: 'dominion', from: '1867-01-01', to: '1981-12-31', parent: 'british-isles', color: 'britishOverseas', importance: 4.0, minZoom: 1.8, label: [-98.0, 56.0], source: 'Dominion_of_Canada' }, CANADA),
    polygon('canada-1982', { zh: '加拿大', en: 'CANADA', type: 'federation', from: '1982-01-01', to: '2025-12-31', parent: null, color: 'britishOverseas', importance: 4.0, minZoom: 1.8, label: [-98.0, 56.0], source: 'Canada' }, CANADA),
    polygon('united-states-1776', { zh: '美国', en: 'UNITED STATES', type: 'republic', from: '1776-01-01', to: '1782-12-31', parent: 'united-states', color: 'american', importance: 4.7, minZoom: 1.7, label: [-86.0, 36.0], source: 'United_States_Declaration_of_Independence' }, US_1776),
    polygon('united-states-1783', { zh: '美国', en: 'UNITED STATES', type: 'republic', from: '1783-01-01', to: '1802-12-31', parent: 'united-states', color: 'american', importance: 4.7, minZoom: 1.7, label: [-86.0, 36.5], source: 'Treaty_of_Paris_(1783)' }, US_1783),
    polygon('united-states-1803', { zh: '美国', en: 'UNITED STATES', type: 'republic', from: '1803-01-01', to: '1818-12-31', parent: 'united-states', color: 'american', importance: 4.7, minZoom: 1.7, label: [-91.0, 37.0], source: 'Louisiana_Purchase' }, US_1803),
    polygon('united-states-1819', { zh: '美国', en: 'UNITED STATES', type: 'republic', from: '1819-01-01', to: '1847-12-31', parent: 'united-states', color: 'american', importance: 4.7, minZoom: 1.7, label: [-94.0, 36.5], source: 'Adams–Onís_Treaty' }, US_1819),
    polygon('united-states-1848', { zh: '美国', en: 'UNITED STATES', type: 'republic', from: '1848-01-01', to: '1860-12-31', parent: 'united-states', color: 'american', importance: 4.7, minZoom: 1.7, label: [-100.0, 38.0], source: 'Mexican–American_War' }, US_CONTIGUOUS),
    polygon('union-states', { zh: '联邦（北）', en: 'UNION', type: 'federation', from: '1861-01-01', to: '1864-12-31', parent: 'united-states', color: 'american', importance: 4.7, minZoom: 1.7, label: [-101.0, 41.5], source: 'Union_(American_Civil_War)' }, UNION_STATES),
    polygon('confederate-states', { zh: '邦联（南）', en: 'CONFEDERACY', type: 'confederation', from: '1861-01-01', to: '1864-12-31', parent: null, color: 'confederate', importance: 4.1, minZoom: 1.7, label: [-88.5, 33.0], source: 'Confederate_States_of_America' }, CONFEDERATE_STATES),
    polygon('united-states-1865', { zh: '美国', en: 'UNITED STATES', type: 'republic', from: '1865-01-01', to: '2025-12-31', parent: null, color: 'american', importance: 5, minZoom: 1.5, label: [-100.0, 38.0], source: 'United_States' }, US_CONTIGUOUS),
  ],
};
