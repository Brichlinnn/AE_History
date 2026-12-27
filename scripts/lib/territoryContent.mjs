/**
 * Shared editorial presentation rules for historical territory cards.
 * Kept offline and deterministic so validators and tests consume one vocabulary.
 */
export const TERRITORY_FALLBACK_OVERVIEW =
  '该时期此区域以示意覆盖显示，暂无更细分的独立政区资料。';
export const TERRITORY_OVERVIEW_MIN = 35;
export const TERRITORY_OVERVIEW_MAX = 90;

/** English source taxonomy → reader-facing Chinese type labels. */
export const POLITY_TYPE_ZH = Object.freeze({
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
});

export function getPolityTypeZh(polityType) {
  return POLITY_TYPE_ZH[polityType] ?? '政区';
}

export function countOverviewSentences(value) {
  return (String(value).match(/[。！？!?]/g) ?? []).length;
}

/**
 * overview_zh is required for every feature. The exact generic fallback is
 * intentionally shorter than 35 characters; other summaries must be 35–90
 * characters and use one or two sentences.
 */
export function validateTerritoryOverview(value, { polityType, layerRole } = {}) {
  const errors = [];
  if (typeof value !== 'string' || value.trim().length === 0) {
    return ['overview_zh is required and must be a non-empty string'];
  }
  const overview = value.trim();
  if (overview !== value) errors.push('overview_zh must not have leading or trailing whitespace');
  const isGenericFallback =
    overview === TERRITORY_FALLBACK_OVERVIEW &&
    (layerRole === 'land' || polityType === 'undivided');
  if (overview.length > TERRITORY_OVERVIEW_MAX) {
    errors.push(`overview_zh exceeds ${TERRITORY_OVERVIEW_MAX} characters (${overview.length})`);
  }
  if (!isGenericFallback && overview.length < TERRITORY_OVERVIEW_MIN) {
    errors.push(
      `overview_zh below ${TERRITORY_OVERVIEW_MIN} characters (${overview.length}); only the exact generic fallback is exempt`,
    );
  }
  if (overview !== TERRITORY_FALLBACK_OVERVIEW) {
    const sentences = countOverviewSentences(overview);
    if (sentences < 1 || sentences > 2) {
      errors.push(`overview_zh must contain one or two sentences (${sentences})`);
    }
  }
  return errors;
}
