import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  POLITY_TYPE_ZH,
  TERRITORY_FALLBACK_OVERVIEW,
  TERRITORY_OVERVIEW_MAX,
  TERRITORY_OVERVIEW_MIN,
  validateTerritoryOverview,
} from '../../scripts/lib/territoryContent.mjs';
import {
  POLITY_TYPE_ZH as CARD_TYPE_ZH,
  TERRITORY_FALLBACK_OVERVIEW as CARD_FALLBACK_OVERVIEW,
  buildTerritoryCardModel,
  formatTerritoryYears,
  getPolityTypeZh,
  getTerritoryKicker,
  getTerritoryOverview,
  getTerritorySourceUrl,
} from '../../src/lib/territoryCard';

const root = path.resolve(__dirname, '..', '..');
const territories = JSON.parse(fs.readFileSync(path.join(root, 'data', 'territories.geojson'), 'utf8')) as {
  features: Array<{ properties: Record<string, unknown> }>;
};
const propertiesById = new Map(territories.features.map((feature) => [feature.properties.id as string, feature.properties]));
const commonIds = [
  'great-britain-1707',
  'united-kingdom-1801',
  'england-1600',
  'scotland-1600',
  'ireland-1937',
  'france-1600',
  'spain-1600',
  'portugal-1600',
  'dutch-republic',
  'austrian-netherlands',
  'prussia-1701',
  'german-empire',
  'austria-hungary',
  'russian-empire',
  'soviet-union',
  'poland-lithuania',
  'sweden-1600',
  'denmark-norway',
  'ottoman-empire',
  'united-states-1776',
  'british-north-america',
  'new-france',
  'new-spain',
  'canada-dominion',
];

describe('historical territory overviews and Chinese type labels', () => {
  it('ships a valid overview_zh for every territory feature with common clickable polities covered', () => {
    expect(territories.features).toHaveLength(134);
    for (const feature of territories.features) {
      const properties = feature.properties;
      expect(
        validateTerritoryOverview(properties.overview_zh, {
          polityType: properties.polity_type,
          layerRole: properties.layer_role,
        }),
        String(properties.id),
      ).toEqual([]);
    }
    expect(commonIds.filter((id) => !String(propertiesById.get(id)?.overview_zh ?? '').trim())).toEqual([]);
    for (const id of commonIds) {
      const overview = String(propertiesById.get(id)?.overview_zh ?? '');
      expect(overview.length, id).toBeGreaterThanOrEqual(TERRITORY_OVERVIEW_MIN);
      expect(overview.length, id).toBeLessThanOrEqual(TERRITORY_OVERVIEW_MAX);
      expect(overview, id).not.toBe(TERRITORY_FALLBACK_OVERVIEW);
    }
    const landFallbacks = territories.features.filter((feature) => feature.properties.layer_role === 'land');
    expect(landFallbacks).toHaveLength(7);
    for (const feature of landFallbacks) expect(feature.properties.overview_zh).toBe(TERRITORY_FALLBACK_OVERVIEW);
    const dataMin = Math.min(...territories.features.map((feature) => String(feature.properties.overview_zh).length));
    const dataMax = Math.max(...territories.features.map((feature) => String(feature.properties.overview_zh).length));
    expect(dataMin).toBe(TERRITORY_FALLBACK_OVERVIEW.length);
    expect(dataMax).toBeLessThanOrEqual(TERRITORY_OVERVIEW_MAX);
  });

  it('maps every data polity_type to Chinese, keeps TS/validator vocabularies aligned, never leaks English tokens', () => {
    expect(CARD_TYPE_ZH).toEqual(POLITY_TYPE_ZH);
    expect(CARD_FALLBACK_OVERVIEW).toBe(TERRITORY_FALLBACK_OVERVIEW);
    const types = [...new Set(territories.features.map((feature) => feature.properties.polity_type as string))];
    for (const type of types) {
      expect(Object.hasOwn(POLITY_TYPE_ZH, type), type).toBe(true);
      expect(getPolityTypeZh(type), type).toMatch(/[\u3400-\u9fff]/);
      expect(getPolityTypeZh(type), type).not.toBe(type);
    }
    expect(getPolityTypeZh('kingdom')).toBe('王国');
    expect(getPolityTypeZh('republic')).toBe('共和国');
    expect(getPolityTypeZh('empire')).toBe('帝国');
    expect(getPolityTypeZh('colonial')).toBe('殖民地');
    expect(getPolityTypeZh('undivided')).toBe('未细分区域');
    expect(getPolityTypeZh('unknown-english-token')).toBe('政区');
    expect(getTerritoryKicker('kingdom')).toBe('历史政区');
    expect(getTerritoryKicker('undivided')).toBe('历史疆域');
  });

  it('requires overview_zh, enforces 35–90 characters and one or two sentences with only the exact generic fallback exempt', () => {
    expect(validateTerritoryOverview(undefined, {})).toEqual(['overview_zh is required and must be a non-empty string']);
    expect(validateTerritoryOverview('   ', {})).toEqual(['overview_zh is required and must be a non-empty string']);
    expect(validateTerritoryOverview('太短的概述。', {})).toEqual(expect.arrayContaining([expect.stringContaining('below 35')]));
    expect(validateTerritoryOverview('这是一段很长的概述，'.repeat(12), {})).toEqual(expect.arrayContaining([expect.stringContaining('exceeds 90')]));
    expect(validateTerritoryOverview('第一句内容足够长以通过长度检查但有三句。第二句。第三句。', {})).toEqual(
      expect.arrayContaining([expect.stringContaining('one or two sentences')]),
    );
    expect(validateTerritoryOverview(TERRITORY_FALLBACK_OVERVIEW, { layerRole: 'land', polityType: 'undivided' })).toEqual([]);
    expect(validateTerritoryOverview(TERRITORY_FALLBACK_OVERVIEW, { polityType: 'undivided' })).toEqual([]);
    expect(validateTerritoryOverview(TERRITORY_FALLBACK_OVERVIEW, { polityType: 'kingdom' })).toEqual(
      expect.arrayContaining([expect.stringContaining('below 35')]),
    );
  });

  it('builds the reader-facing card model without technical/source leakage in the main card', () => {
    const gb = propertiesById.get('great-britain-1707')!;
    const model = buildTerritoryCardModel(gb);
    expect(model).toMatchObject({
      kicker: '历史政区',
      titleZh: '大不列颠王国',
      titleEn: 'GREAT BRITAIN',
      era: '1707–1800',
      typeZh: '王国',
      overviewZh: gb.overview_zh,
      sourceUrl: 'https://en.wikipedia.org/wiki/Kingdom_of_Great_Britain',
    });
    expect(model.kicker).not.toContain('SEED');
    const mainText = [model.kicker, model.titleZh, model.titleEn, model.era, model.typeZh, model.overviewZh].join(' ');
    expect(mainText).not.toMatch(/seed|source_status|GeoJSON|非精确边界|来源待核|简化/i);
    expect(mainText).not.toMatch(/\b(kingdom|republic|empire|colonial|undivided|province|dominion)\b/i);
    const fallback = propertiesById.get('land-fallback-europe')!;
    const fallbackModel = buildTerritoryCardModel(fallback);
    expect(fallbackModel.kicker).toBe('历史疆域');
    expect(fallbackModel.typeZh).toBe('未细分区域');
    expect(fallbackModel.overviewZh).toBe(TERRITORY_FALLBACK_OVERVIEW);
    expect(fallbackModel.sourceUrl).toBe('https://www.naturalearthdata.com/');
  });

  it('uses the generic overview fallback when a legacy feature lacks overview and hides unavailable source links', () => {
    expect(getTerritoryOverview(undefined)).toBe(TERRITORY_FALLBACK_OVERVIEW);
    expect(getTerritoryOverview('   ')).toBe(TERRITORY_FALLBACK_OVERVIEW);
    expect(getTerritoryOverview('  自定义概述。  ')).toBe('自定义概述。');
    expect(getTerritorySourceUrl(undefined)).toBeNull();
    expect(getTerritorySourceUrl('not-a-url')).toBeNull();
    expect(getTerritorySourceUrl(' https://example.org/source ')).toBe('https://example.org/source');
    const legacy = buildTerritoryCardModel({ name_zh: '旧记录', name_en: 'OLD', polity_type: 'kingdom', active_from: '1700-01-01', active_to: null });
    expect(legacy.overviewZh).toBe(TERRITORY_FALLBACK_OVERVIEW);
    expect(legacy.sourceUrl).toBeNull();
    expect(formatTerritoryYears('1707-01-01', '1800-12-31')).toBe('1707–1800');
    expect(formatTerritoryYears('1959-01-01', null)).toBe('1959–至今');
  });
});
