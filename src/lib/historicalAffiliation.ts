import type { CountryCode } from '../types/historyAtlas';

export interface HistoricalAffiliation {
  label: string;
  labelEn: string;
  shortEn: string;
  /** Internal stream/filter grouping remains UK/US/BOTH/OTHER. */
  group: CountryCode;
}

const DAY_1707 = '1707-01-01';
const DAY_1776 = '1776-07-04';
const DAY_1783 = '1783-09-03';
const DAY_1801 = '1801-01-01';
const DAY_1922 = '1922-12-06';
const DAY_1937 = '1937-12-29';

function isIrishLocation(lat: number, lon: number): boolean {
  return lat >= 51.2 && lat <= 55.65 && lon >= -11.2 && lon <= -5.2;
}

function isNorthernIrelandLocation(lat: number, lon: number): boolean {
  return lat >= 54 && lat <= 55.45 && lon >= -8.4 && lon <= -5.2;
}

function isScottishLocation(lat: number, lon: number): boolean {
  return lat >= 54.6 && lat <= 61.1 && lon >= -8.8 && lon <= -0.7;
}

function affiliation(
  label: string,
  labelEn: string,
  shortEn: string,
  group: CountryCode,
): HistoricalAffiliation {
  return { label, labelEn, shortEn, group };
}

/**
 * User-visible affiliation for a specific dated event. The internal `country`
 * grouping is intentionally preserved; only the historical wording changes.
 * Dates are compared as ISO strings (UTC calendar dates), never local time.
 */
export function getHistoricalAffiliation(
  date: string,
  country: CountryCode,
  lat: number,
  lon: number,
): HistoricalAffiliation {
  if (country === 'UK') {
    const irish = isIrishLocation(lat, lon);
    if (irish && date >= DAY_1922) {
      if (isNorthernIrelandLocation(lat, lon)) {
        return affiliation('北爱尔兰（联合王国）', 'Northern Ireland (United Kingdom)', 'UK·NI', 'UK');
      }
      if (date < DAY_1937) {
        return affiliation('爱尔兰自由邦', 'Irish Free State', 'IFS', 'UK');
      }
      return affiliation('爱尔兰', 'Ireland', 'IE', 'UK');
    }
    if (irish) {
      if (date < DAY_1801) return affiliation('爱尔兰王国', 'Kingdom of Ireland', 'IRL', 'UK');
      return affiliation('联合王国', 'United Kingdom', 'UK', 'UK');
    }
    if (date < DAY_1707) {
      return isScottishLocation(lat, lon)
        ? affiliation('苏格兰王国', 'Kingdom of Scotland', 'SCO', 'UK')
        : affiliation('英格兰王国', 'Kingdom of England', 'ENG', 'UK');
    }
    if (date < DAY_1801) return affiliation('大不列颠王国', 'Kingdom of Great Britain', 'GB', 'UK');
    return affiliation('联合王国', 'United Kingdom', 'UK', 'UK');
  }
  if (country === 'US') {
    if (date < DAY_1776) {
      return affiliation('英属北美', 'British North America / English colonies', 'BNA', 'US');
    }
    if (date < DAY_1783) {
      return affiliation('北美合众国（独立中）', 'United States (contested)', 'US', 'US');
    }
    return affiliation('美国', 'United States', 'US', 'US');
  }
  if (country === 'BOTH') {
    if (date < DAY_1776) return affiliation('英帝国跨大西洋', 'British Atlantic', 'ATL', 'BOTH');
    if (date < DAY_1801) return affiliation('大不列颠与美国', 'Great Britain & United States', 'GB–US', 'BOTH');
    return affiliation('联合王国与美国', 'United Kingdom & United States', 'UK–US', 'BOTH');
  }
  return affiliation('其他', 'Other', 'OTHER', 'OTHER');
}

/** Era-appropriate heading for an internal filter group/count at a reference date. */
export function getHistoricalGroupMeta(
  country: CountryCode,
  referenceDate: string,
): HistoricalAffiliation {
  if (country === 'UK') {
    if (referenceDate < DAY_1707) return affiliation('英格兰 / 苏格兰王国', 'England / Scotland', 'ENG·SCO', 'UK');
    if (referenceDate < DAY_1801) return affiliation('大不列颠王国', 'Kingdom of Great Britain', 'GB', 'UK');
    if (referenceDate < DAY_1922) return affiliation('联合王国', 'United Kingdom', 'UK', 'UK');
    return affiliation('联合王国（含北爱尔兰）', 'United Kingdom (incl. Northern Ireland)', 'UK', 'UK');
  }
  if (country === 'US') {
    if (referenceDate < DAY_1776) return affiliation('英属北美', 'British North America / English colonies', 'BNA', 'US');
    if (referenceDate < DAY_1783) return affiliation('北美合众国（独立中）', 'United States (contested)', 'US', 'US');
    return affiliation('美国', 'United States', 'US', 'US');
  }
  if (country === 'BOTH') {
    if (referenceDate < DAY_1776) return affiliation('英帝国跨大西洋', 'British Atlantic', 'ATL', 'BOTH');
    if (referenceDate < DAY_1801) return affiliation('大不列颠与美国', 'Great Britain & United States', 'GB–US', 'BOTH');
    return affiliation('联合王国与美国', 'United Kingdom & United States', 'UK–US', 'BOTH');
  }
  return affiliation('其他', 'Other', 'OTHER', 'OTHER');
}
