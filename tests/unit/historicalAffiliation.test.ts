import { describe, expect, it } from 'vitest';
import {
  getExpectedRegionalCode,
  getHistoricalAffiliation,
  getHistoricalGroupMeta,
} from '../../src/lib/historicalAffiliation';

const BOSTON = { lat: 42.3601, lon: -71.0589 };
const LONDON = { lat: 51.5074, lon: -0.1278 };
const EDINBURGH = { lat: 55.9533, lon: -3.1883 };
const DUBLIN = { lat: 53.3498, lon: -6.2603 };
const DERRY = { lat: 54.9966, lon: -7.3086 };
const BELFAST = { lat: 54.5973, lon: -5.9301 };
const PARIS = { lat: 48.8566, lon: 2.3522 };

describe('date-aware user-visible country affiliations', () => {
  it('labels pre-1776 North American events as British North America, never 美国 US', () => {
    for (const date of ['1607-05-14', '1630-09-07', '1701-10-09', '1775-04-19']) {
      const result = getHistoricalAffiliation(date, 'US', BOSTON.lat, BOSTON.lon);
      expect(result.label).toBe('英属北美');
      expect(result.shortEn).toBe('BNA');
      expect(result.labelEn).toContain('British North America');
      expect(result.label).not.toContain('美国');
      expect(result.group).toBe('US');
    }
    expect(getHistoricalAffiliation('1776-07-04', 'US', BOSTON.lat, BOSTON.lon).label).toBe('北美合众国（独立中）');
    expect(getHistoricalAffiliation('1783-09-03', 'US', PARIS.lat, PARIS.lon).label).toBe('美国');
    expect(getHistoricalAffiliation('2025-11-04', 'US', BOSTON.lat, BOSTON.lon).shortEn).toBe('US');
  });

  it('distinguishes England, Scotland, Great Britain and the United Kingdom by date', () => {
    expect(getHistoricalAffiliation('1630-07-01', 'UK', LONDON.lat, LONDON.lon).label).toBe('英格兰王国');
    expect(getHistoricalAffiliation('1630-07-01', 'UK', EDINBURGH.lat, EDINBURGH.lon).label).toBe('苏格兰王国');
    expect(getHistoricalAffiliation('1702-03-08', 'UK', LONDON.lat, LONDON.lon).label).toBe('英格兰王国');
    expect(getHistoricalAffiliation('1707-01-01', 'UK', LONDON.lat, LONDON.lon).label).toBe('大不列颠王国');
    expect(getHistoricalAffiliation('1707-01-01', 'UK', EDINBURGH.lat, EDINBURGH.lon).label).toBe('大不列颠王国');
    expect(getHistoricalAffiliation('1800-12-31', 'UK', LONDON.lat, LONDON.lon).label).toBe('大不列颠王国');
    expect(getHistoricalAffiliation('1801-01-01', 'UK', LONDON.lat, LONDON.lon).label).toBe('联合王国');
    expect(getHistoricalAffiliation('1922-01-01', 'UK', LONDON.lat, LONDON.lon).label).toBe('联合王国');
  });

  it('distinguishes the Irish Free State, Ireland and Northern Ireland after 1922', () => {
    expect(getHistoricalAffiliation('1922-12-05', 'UK', DUBLIN.lat, DUBLIN.lon).label).toBe('联合王国');
    expect(getHistoricalAffiliation('1922-12-06', 'UK', DUBLIN.lat, DUBLIN.lon).label).toBe('爱尔兰自由邦');
    expect(getHistoricalAffiliation('1937-12-28', 'UK', DUBLIN.lat, DUBLIN.lon).label).toBe('爱尔兰自由邦');
    expect(getHistoricalAffiliation('1937-12-29', 'UK', DUBLIN.lat, DUBLIN.lon).label).toBe('爱尔兰');
    expect(getHistoricalAffiliation('1972-01-30', 'UK', DERRY.lat, DERRY.lon).label).toBe('北爱尔兰（联合王国）');
    expect(getHistoricalAffiliation('1998-04-10', 'UK', BELFAST.lat, BELFAST.lon).label).toBe('北爱尔兰（联合王国）');
    expect(getHistoricalAffiliation('1801-01-01', 'UK', DUBLIN.lat, DUBLIN.lon).label).toBe('联合王国');
    expect(getHistoricalAffiliation('1600-01-01', 'UK', DUBLIN.lat, DUBLIN.lon).label).toBe('爱尔兰王国');
  });

  it('uses era-appropriate wording for BOTH and OTHER while preserving internal groups', () => {
    expect(getHistoricalAffiliation('1765-03-22', 'BOTH', LONDON.lat, LONDON.lon).label).toBe('英帝国跨大西洋');
    expect(getHistoricalAffiliation('1783-09-03', 'BOTH', PARIS.lat, PARIS.lon).label).toBe('大不列颠与美国');
    expect(getHistoricalAffiliation('1814-12-24', 'BOTH', LONDON.lat, LONDON.lon).label).toBe('联合王国与美国');
    expect(getHistoricalAffiliation('2001-09-11', 'OTHER', 40, -74)).toMatchObject({
      label: '其他',
      shortEn: 'OTHER',
      group: 'OTHER',
    });
    for (const group of ['UK', 'US', 'BOTH', 'OTHER'] as const) {
      expect(getHistoricalAffiliation('1630-01-01', group, LONDON.lat, LONDON.lon).group).toBe(group);
    }
  });
});

describe('era-appropriate filter/count headings', () => {
  it('never calls the early modern UK/US groups modern US/UK labels', () => {
    expect(getHistoricalGroupMeta('UK', '1630-07-01').label).toBe('英格兰 / 苏格兰王国');
    expect(getHistoricalGroupMeta('US', '1630-07-01').label).toBe('英属北美');
    expect(getHistoricalGroupMeta('BOTH', '1630-07-01').label).toBe('英帝国跨大西洋');
    expect(getHistoricalGroupMeta('US', '1630-07-01').label).not.toContain('美国');
    expect(getHistoricalGroupMeta('UK', '1707-01-01').label).toBe('大不列颠王国');
    expect(getHistoricalGroupMeta('UK', '1801-01-01').label).toBe('联合王国');
    expect(getHistoricalGroupMeta('UK', '1922-12-06').label).toBe('联合王国（含北爱尔兰）');
    expect(getHistoricalGroupMeta('US', '1783-09-03').label).toBe('美国');
    expect(getHistoricalGroupMeta('BOTH', '1801-01-01').label).toBe('联合王国与美国');
  });
});

describe('Alaska and Hawaii era-specific affiliations', () => {
  const alaska = { lat: 64.2, lon: -149.9 };
  const hawaii = { lat: 21.3, lon: -157.86 };

  it('switches Alaska from indigenous to Russian America to US district/territory/state', () => {
    const cases: Array<[string, string]> = [
      ['1600-01-01', '阿拉斯加原住民区域（示意）'],
      ['1740-12-31', '阿拉斯加原住民区域（示意）'],
      ['1741-01-01', '俄属美洲（示意）'],
      ['1784-08-03', '俄属美洲（示意）'],
      ['1866-12-31', '俄属美洲（示意）'],
      ['1867-01-01', '美国阿拉斯加属地/军区'],
      ['1911-12-31', '美国阿拉斯加属地/军区'],
      ['1912-01-01', '阿拉斯加领地'],
      ['1958-12-31', '阿拉斯加领地'],
      ['1959-01-01', '美国阿拉斯加州'],
      ['1997-07-01', '美国阿拉斯加州'],
      ['2025-12-31', '美国阿拉斯加州'],
    ];
    for (const [date, label] of cases) {
      const value = getHistoricalAffiliation(date, date < '1867-01-01' ? 'OTHER' : 'US', alaska.lat, alaska.lon);
      expect(value.label, date).toBe(label);
      expect(value.labelEn, date).toContain(
        date < '1741-01-01'
          ? 'Indigenous'
          : date < '1867-01-01'
            ? 'Russian America'
            : date < '1912-01-01'
              ? 'District'
              : date < '1959-01-01'
                ? 'Alaska'
                : 'United States',
      );
    }
    expect(getExpectedRegionalCode('1741-07-15', alaska.lat, alaska.lon)).toBe('russian-america');
    expect(getExpectedRegionalCode('1867-10-18', 57.05, -135.33)).toBe('alaska-us-district');
    expect(getHistoricalAffiliation('1741-07-15', 'OTHER', alaska.lat, alaska.lon).label).not.toContain('美国');
    expect(getHistoricalAffiliation('1997-07-01', 'US', alaska.lat, alaska.lon).shortEn).toBe('AK-US');
  });

  it('switches Hawaii from chiefdoms to kingdom, republic, US territory and US state', () => {
    const cases: Array<[string, string]> = [
      ['1600-01-01', '夏威夷原住民/酋邦（示意）'],
      ['1778-01-18', '夏威夷原住民/酋邦（示意）'],
      ['1794-12-31', '夏威夷原住民/酋邦（示意）'],
      ['1795-01-01', '夏威夷王国'],
      ['1810-01-01', '夏威夷王国'],
      ['1892-12-31', '夏威夷王国'],
      ['1893-01-01', '夏威夷共和国（过渡示意）'],
      ['1897-12-31', '夏威夷共和国（过渡示意）'],
      ['1898-01-01', '美国夏威夷领地'],
      ['1941-12-07', '美国夏威夷领地'],
      ['1958-12-31', '美国夏威夷领地'],
      ['1959-01-01', '美国夏威夷州'],
      ['1997-07-01', '美国夏威夷州'],
      ['2025-12-31', '美国夏威夷州'],
    ];
    for (const [date, label] of cases) {
      const value = getHistoricalAffiliation(date, date < '1898-01-01' ? 'OTHER' : 'US', hawaii.lat, hawaii.lon);
      expect(value.label, date).toBe(label);
    }
    expect(getExpectedRegionalCode('1778-01-18', 21.9567, -159.7861)).toBe('hawaii-indigenous');
    expect(getExpectedRegionalCode('1898-08-12', hawaii.lat, hawaii.lon)).toBe('hawaii-us-territory');
    expect(getExpectedRegionalCode('1959-08-21', hawaii.lat, hawaii.lon)).toBe('hawaii-us-state');
  });

  it('honours explicit event affiliation metadata and maps Pearl Harbor to the US territory', () => {
    const district = getHistoricalAffiliation('1867-03-30', 'US', 38.9072, -77.0369, 'alaska-us-district');
    expect(district).toMatchObject({ label: '美国阿拉斯加属地/军区', shortEn: 'AK-DIST', group: 'US' });
    const pearl = getHistoricalAffiliation('1941-12-07', 'US', 21.367, -157.95, 'hawaii-us-territory');
    expect(pearl).toMatchObject({ label: '美国夏威夷领地', shortEn: 'HI-TERR', group: 'US' });
    expect(getHistoricalAffiliation('1941-12-07', 'US', 21.367, -157.95).label).toBe('美国夏威夷领地');
  });
});
