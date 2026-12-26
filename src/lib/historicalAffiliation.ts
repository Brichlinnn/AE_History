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
const DAY_1795 = '1795-01-01';
const DAY_1893 = '1893-01-01';
const DAY_1898 = '1898-01-01';
const DAY_1741 = '1741-01-01';
const DAY_1867 = '1867-01-01';
const DAY_1912 = '1912-01-01';
const DAY_1959 = '1959-01-01';

function isAlaskaLocation(lat: number, lon: number): boolean {
  return lat >= 51 && lat <= 72.6 && lon >= -180 && lon <= -129;
}

function isHawaiiLocation(lat: number, lon: number): boolean {
  return lat >= 18 && lat <= 29 && lon >= -179 && lon <= -154;
}

export function getExpectedRegionalCode(date: string, lat: number, lon: number): string | null {
  if (isAlaskaLocation(lat, lon)) {
    if (date < DAY_1741) return 'alaska-indigenous';
    if (date < DAY_1867) return 'russian-america';
    if (date < DAY_1912) return 'alaska-us-district';
    if (date < DAY_1959) return 'alaska-territory';
    return 'alaska-state';
  }
  if (isHawaiiLocation(lat, lon)) {
    if (date < DAY_1795) return 'hawaii-indigenous';
    if (date < DAY_1893) return 'hawaii-kingdom';
    if (date < DAY_1898) return 'hawaii-republic';
    if (date < DAY_1959) return 'hawaii-us-territory';
    return 'hawaii-us-state';
  }
  return null;
}

const REGIONAL_AFFILIATIONS: Record<string, { label: string; labelEn: string; shortEn: string }> = {
  'alaska-indigenous': { label: '阿拉斯加原住民区域（示意）', labelEn: 'Alaska · Indigenous Peoples (schematic)', shortEn: 'AK-IND' },
  'russian-america': { label: '俄属美洲（示意）', labelEn: 'Russian America (schematic)', shortEn: 'RUS-AM' },
  'alaska-us-district': { label: '美国阿拉斯加属地/军区', labelEn: 'Alaska · U.S. District', shortEn: 'AK-DIST' },
  'alaska-territory': { label: '阿拉斯加领地', labelEn: 'Territory of Alaska', shortEn: 'AK-TERR' },
  'alaska-state': { label: '美国阿拉斯加州', labelEn: 'Alaska · United States', shortEn: 'AK-US' },
  'hawaii-indigenous': { label: '夏威夷原住民/酋邦（示意）', labelEn: 'Hawaiian Islands · Chiefdoms (schematic)', shortEn: 'HI-PRE' },
  'hawaii-kingdom': { label: '夏威夷王国', labelEn: 'Hawaiian Kingdom', shortEn: 'HI-KING' },
  'hawaii-republic': { label: '夏威夷共和国（过渡示意）', labelEn: 'Republic of Hawaii (transitional)', shortEn: 'HI-REP' },
  'hawaii-us-territory': { label: '美国夏威夷领地', labelEn: 'Hawaii · U.S. Territory', shortEn: 'HI-TERR' },
  'hawaii-us-state': { label: '美国夏威夷州', labelEn: 'Hawaii · United States', shortEn: 'HI-US' },
};

export const REGIONAL_AFFILIATION_CODES = Object.keys(REGIONAL_AFFILIATIONS);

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
  affiliationCode?: string | null,
): HistoricalAffiliation {
  if (affiliationCode && REGIONAL_AFFILIATIONS[affiliationCode]) {
    const regional = REGIONAL_AFFILIATIONS[affiliationCode];
    return affiliation(regional.label, regional.labelEn, regional.shortEn, country);
  }
  // Alaska and Hawaii are judged by their own historical timeline before the
  // generic British/US colonial rules (e.g. Cook reaching Hawaii is not
  // "Kingdom of England", and 19th-century Alaska is not the United States).
  const regionalCode = getExpectedRegionalCode(date, lat, lon);
  if (regionalCode) {
    const regional = REGIONAL_AFFILIATIONS[regionalCode];
    return affiliation(regional.label, regional.labelEn, regional.shortEn, country);
  }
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
