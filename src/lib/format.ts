import type { CountryCode, EventCategory, HistoryEvent, SourceStatus } from '../types/historyAtlas';

export interface CountryMeta {
  label: string;
  labelEn: string;
  shortEn: string;
}

export const COUNTRY_META: Record<CountryCode, CountryMeta> = {
  UK: { label: '英国', labelEn: 'United Kingdom', shortEn: 'UK' },
  US: { label: '美国', labelEn: 'United States', shortEn: 'US' },
  BOTH: { label: '英美共有', labelEn: 'Anglo-American', shortEn: 'BOTH' },
  OTHER: { label: '其他', labelEn: 'Other', shortEn: 'OTHER' },
};

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  politics: '政治',
  war: '战争',
  treaty: '条约',
  economy: '经济',
  society: '社会',
  science: '科学',
  culture: '文化',
  disaster: '灾难',
  rights: '权利',
  exploration: '探索',
};

export const CATEGORY_EN_LABELS: Record<EventCategory, string> = {
  politics: 'Politics',
  war: 'War',
  treaty: 'Treaty',
  economy: 'Economy',
  society: 'Society',
  science: 'Science',
  culture: 'Culture',
  disaster: 'Disaster',
  rights: 'Rights',
  exploration: 'Exploration',
};

export const SOURCE_STATUS_META: Record<SourceStatus, { label: string; description: string }> = {
  verified: { label: '已核验', description: '来源与日期已逐条核对' },
  seed: { label: '演示数据', description: '来源待核，仅作演示与线索' },
};

const IMPORTANCE_LABELS: Record<number, string> = {
  1: '背景',
  2: '一般',
  3: '重要',
  4: '重大',
  5: '里程碑',
};

export function countryLabel(country: CountryCode): string {
  return COUNTRY_META[country].label;
}

export function categoryLabel(category: EventCategory): string {
  return CATEGORY_LABELS[category];
}

export function importanceLabel(importance: number): string {
  return IMPORTANCE_LABELS[importance] ?? '背景';
}

export function formatEventDateRange(event: Pick<HistoryEvent, 'date_start' | 'date_end'>): string {
  if (!event.date_end || event.date_end === event.date_start) return event.date_start;
  return `${event.date_start} 至 ${event.date_end}`;
}

export function formatCoords(lat: number, lon: number): string {
  const latText = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const lonText = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
  return `${latText} · ${lonText}`;
}

export function formatSourceHost(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return '来源链接';
  }
}
