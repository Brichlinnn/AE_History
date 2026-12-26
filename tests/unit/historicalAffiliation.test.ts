import { describe, expect, it } from 'vitest';
import { getHistoricalAffiliation, getHistoricalGroupMeta } from '../../src/lib/historicalAffiliation';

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
