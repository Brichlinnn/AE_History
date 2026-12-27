import { MAX_DATE, MIN_DATE, daysInMonth, type Granularity } from './time';

export interface DateJumpTarget {
  raw: string;
  /** Canonical ISO anchor date within the supported range. */
  date: string;
  granularity: Granularity;
  /** Short human label used by suggestions and the success notice. */
  label: string;
  /** True when the typed calendar date was clamped to a range boundary. */
  outOfRange: boolean;
}

export type SearchDateParse =
  | { kind: 'none' }
  | { kind: 'invalid'; raw: string; message: string }
  | ({ kind: 'jump' } & DateJumpTarget);

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Format the suggestion/notice label at the precision the user entered. */
export function formatDateJumpLabel(date: string, granularity: Granularity): string {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  if (granularity === 'year') return `${year} 年`;
  if (granularity === 'month') return `${year} 年 ${month} 月`;
  return date;
}

/**
 * Recognize ONLY a pure year/month/day query. Any extra words remain normal
 * place/event text search. Valid calendar dates outside 1600–2025 keep their
 * precision and clamp to the nearest allowed boundary; malformed calendar
 * values return visible invalid feedback instead of jumping.
 */
export function parseSearchDate(rawQuery: string): SearchDateParse {
  const raw = rawQuery.trim();
  if (!raw) return { kind: 'none' };

  let match: RegExpExecArray | null;
  let year: number;
  let month = 1;
  let day = 1;
  let granularity: Granularity;
  if ((match = /^(\d{4})$/.exec(raw)) || (match = /^(\d{4})\s*年\s*$/.exec(raw))) {
    year = Number(match[1]);
    granularity = 'year';
  } else if ((match = /^(\d{4})-(\d{1,2})$/.exec(raw)) || (match = /^(\d{4})\s*年\s*(\d{1,2})\s*月\s*$/.exec(raw))) {
    year = Number(match[1]);
    month = Number(match[2]);
    granularity = 'month';
  } else if ((match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw)) || (match = /^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日\s*$/.exec(raw))) {
    year = Number(match[1]);
    month = Number(match[2]);
    day = Number(match[3]);
    granularity = 'day';
  } else {
    return { kind: 'none' };
  }

  if (granularity !== 'year' && (month < 1 || month > 12)) {
    return { kind: 'invalid', raw, message: '月份无效，请输入 1–12 月' };
  }
  if (granularity === 'day' && (day < 1 || day > daysInMonth(year, month))) {
    return { kind: 'invalid', raw, message: '日期无效，请检查该月天数' };
  }

  const iso = `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
  const outOfRange = iso < MIN_DATE || iso > MAX_DATE;
  const date = outOfRange ? (iso < MIN_DATE ? MIN_DATE : MAX_DATE) : iso;
  return {
    kind: 'jump',
    raw,
    date,
    granularity,
    label: formatDateJumpLabel(date, granularity),
    outOfRange,
  };
}
