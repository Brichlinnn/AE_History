/**
 * Reader-facing labels for the territory detail card (v12).
 * No source/status/geometry jargon is exposed here; disclaimer lives only in
 * the secondary "了解更多" source drawer.
 */
export const TERRITORY_FALLBACK_OVERVIEW =
  '该时期此区域以示意覆盖显示，暂无更细分的独立政区资料。';

export const POLITY_TYPE_ZH: Readonly<Record<string, string>> = {
  kingdom: '王国',
  commonwealth: '联邦共和国',
  dominion: '自治领',
  republic: '共和国',
  union: '共主联合',
  empire: '帝国',
  tsardom: '沙皇国',
  federation: '联邦',
  colonial: '殖民地',
  indigenous: '原住民区域',
  confederation: '邦联',
  undivided: '未细分区域',
  governorate: '总督辖区',
  province: '行省',
  department: '省',
  'grand duchy': '大公国',
  'autonomous grand duchy': '自治大公国',
  dependency: '属地',
  'composite states': '复合政区',
  'client republics': '附属共和国',
  'composite empire': '复合帝国',
  'socialist republic': '社会主义共和国',
  'composite republics': '复合共和国',
  'occupied territory': '被占领土',
  state: '国家',
  territory: '属地',
  'organized territory': '建制属地',
  'composite colonies': '复合殖民地',
  constituent: '构成国',
};

export interface TerritoryCardModel {
  kicker: '历史疆域' | '历史政区';
  titleZh: string;
  titleEn: string;
  era: string;
  typeZh: string;
  overviewZh: string;
  sourceUrl: string | null;
}

const TERRITORY_LIKE_TYPES = new Set([
  'undivided',
  'indigenous',
  'composite states',
  'composite colonies',
  'composite republics',
]);

export function getPolityTypeZh(polityType: string): string {
  // Never leak an English taxonomy token to the reader; legacy/unknown types
  // fall back to a neutral Chinese category.
  return POLITY_TYPE_ZH[polityType] ?? '政区';
}

export function getTerritoryKicker(polityType: string): '历史疆域' | '历史政区' {
  return TERRITORY_LIKE_TYPES.has(polityType) ? '历史疆域' : '历史政区';
}

export function getTerritoryOverview(overviewZh: unknown): string {
  if (typeof overviewZh !== 'string') return TERRITORY_FALLBACK_OVERVIEW;
  const trimmed = overviewZh.trim();
  return trimmed.length > 0 ? trimmed : TERRITORY_FALLBACK_OVERVIEW;
}

export function formatTerritoryYears(activeFrom: string, activeTo: string | null): string {
  const fromYear = activeFrom.slice(0, 4);
  const toYear = activeTo ? activeTo.slice(0, 4) : '至今';
  return `${fromYear}–${toYear}`;
}

export function getTerritorySourceUrl(sourceUrl: unknown): string | null {
  if (typeof sourceUrl !== 'string') return null;
  const trimmed = sourceUrl.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

export function buildTerritoryCardModel(properties: {
  name_zh?: unknown;
  name_en?: unknown;
  polity_type?: unknown;
  active_from?: unknown;
  active_to?: unknown;
  overview_zh?: unknown;
  source_url?: unknown;
}): TerritoryCardModel {
  const polityType = typeof properties.polity_type === 'string' ? properties.polity_type : '';
  const activeFrom = typeof properties.active_from === 'string' ? properties.active_from : '';
  const activeTo = typeof properties.active_to === 'string' ? properties.active_to : null;
  return {
    kicker: getTerritoryKicker(polityType),
    titleZh: typeof properties.name_zh === 'string' ? properties.name_zh : '历史政区',
    titleEn: typeof properties.name_en === 'string' ? properties.name_en : '',
    era: formatTerritoryYears(activeFrom, activeTo),
    typeZh: getPolityTypeZh(polityType),
    overviewZh: getTerritoryOverview(properties.overview_zh),
    sourceUrl: getTerritorySourceUrl(properties.source_url),
  };
}
