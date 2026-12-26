import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DATE,
  DEFAULT_DAY_INDEX,
  GRANULARITY_HINTS,
  GRANULARITY_OPTIONS,
  GRANULARITY_UNIT_LABELS,
  MAX_DATE,
  MAX_DAY_INDEX,
  MAX_FRAME_DELTA_SECONDS,
  MIN_DATE,
  PRESET_YEARS,
  SPEED_OPTIONS,
  TOTAL_DAYS,
  advanceTimelinePosition,
  clampDayIndex,
  clampDayPosition,
  dateRangeText,
  dateToDayIndex,
  dayIndexToDate,
  formatAnchorDateZh,
  formatIsoDateZh,
  getTimelineWindow,
  isValidIsoDate,
  naturalUnitDayCount,
  presetDateForYear,
  shiftIsoDateByYears,
  snapDayIndexToNaturalUnit,
  snapIsoDateToNaturalUnit,
  type Granularity,
  type PlaybackSpeed,
} from '../../src/lib/time';

function advanceFrames(
  startDate: string,
  seconds: number,
  speed: PlaybackSpeed,
  granularity: Granularity,
): { position: number; anchor: string } {
  let position = dateToDayIndex(startDate);
  let remaining = seconds;
  while (remaining > 1e-9) {
    const frame = Math.min(0.1, remaining);
    position = advanceTimelinePosition(position, frame, speed, granularity);
    remaining -= frame;
  }
  return { position, anchor: dayIndexToDate(Math.floor(position + 1e-9)) };
}

describe('timeline constants and UTC date conversion', () => {
  it('exposes the required range, default year, presets, speeds and natural-unit labels', () => {
    expect(MIN_DATE).toBe('1600-01-01');
    expect(MAX_DATE).toBe('2025-12-31');
    expect(DEFAULT_DATE).toBe('1700-01-01');
    expect(PRESET_YEARS).toEqual([1600, 1630, 1707, 1776, 1801, 1815, 1861, 1865, 1914, 1939, 1945, 1963, 2001, 2025]);
    expect(SPEED_OPTIONS).toEqual([0.25, 1, 4]);
    expect(GRANULARITY_OPTIONS.map((option) => option.hint)).toEqual([
      '年粒度 · 自然年视窗',
      '月粒度 · 自然月视窗',
      '日粒度 · 单日视窗',
    ]);
    expect(GRANULARITY_HINTS).toEqual({
      year: '年粒度 · 自然年视窗',
      month: '月粒度 · 自然月视窗',
      day: '日粒度 · 单日视窗',
    });
    expect(GRANULARITY_UNIT_LABELS).toEqual({ year: '年/秒', month: '月/秒', day: '日/秒' });
    expect(MAX_FRAME_DELTA_SECONDS).toBe(0.1);
    expect(presetDateForYear(1776)).toBe('1776-01-01');
    expect(formatAnchorDateZh('1630-03-15', 'year')).toBe('1630');
    expect(formatAnchorDateZh('1630-03-15', 'month')).toBe('1630年3月');
    expect(formatAnchorDateZh('1630-03-15', 'day')).toBe('1630年3月15日');
  });

  it('round-trips ISO dates at both UTC boundaries and across leap years', () => {
    expect(dayIndexToDate(0)).toBe('1600-01-01');
    expect(dayIndexToDate(MAX_DAY_INDEX)).toBe('2025-12-31');
    expect(TOTAL_DAYS).toBe(MAX_DAY_INDEX + 1);
    expect(dayIndexToDate(DEFAULT_DAY_INDEX)).toBe('1700-01-01');
    for (const date of ['1600-02-29', '1700-03-01', '1776-07-04', '1900-01-01', '2000-02-29', '2025-12-31']) {
      expect(dayIndexToDate(dateToDayIndex(date))).toBe(date);
    }
  });

  it('validates Gregorian dates and clamps integer/fractional positions safely', () => {
    expect(isValidIsoDate('1776-02-29')).toBe(true);
    expect(isValidIsoDate('1700-02-29')).toBe(false);
    expect(isValidIsoDate('2025-12-31')).toBe(true);
    expect(isValidIsoDate('2025-13-01')).toBe(false);
    expect(isValidIsoDate('1776-7-4')).toBe(false);
    expect(clampDayIndex(-99)).toBe(0);
    expect(clampDayIndex(MAX_DAY_INDEX + 100)).toBe(MAX_DAY_INDEX);
    expect(clampDayIndex(Number.NaN)).toBe(0);
    expect(clampDayIndex(1700.6)).toBe(1701);
    expect(clampDayPosition(-1)).toBe(0);
    expect(clampDayPosition(MAX_DAY_INDEX + 1)).toBe(MAX_DAY_INDEX);
    expect(clampDayPosition(Number.NaN)).toBe(0);
    expect(clampDayPosition(1700.375)).toBe(1700.375);
  });
});

describe('natural year / month / day windows', () => {
  it('gives 1700 and leap-year 1776 their full natural calendar years', () => {
    const normal = getTimelineWindow(dateToDayIndex('1700-06-15'), 'year');
    expect(normal.startDate).toBe('1700-01-01');
    expect(normal.endDate).toBe('1700-12-31');
    expect(normal.windowDays).toBe(365);
    expect(dateRangeText(normal.startDate, normal.endDate)).toBe('1700-01-01 至 1700-12-31');
    const leap = getTimelineWindow(dateToDayIndex('1776-07-04'), 'year');
    expect(leap.startDate).toBe('1776-01-01');
    expect(leap.endDate).toBe('1776-12-31');
    expect(leap.windowDays).toBe(366);
    expect(leap.endDayIndex - leap.startDayIndex + 1).toBe(366);
  });

  it('uses the real calendar month length including leap February and 31-day months', () => {
    const january = getTimelineWindow(dateToDayIndex('1776-01-31'), 'month');
    expect(january.startDate).toBe('1776-01-01');
    expect(january.endDate).toBe('1776-01-31');
    expect(january.windowDays).toBe(31);
    const february = getTimelineWindow(dateToDayIndex('1776-02-15'), 'month');
    expect(february.startDate).toBe('1776-02-01');
    expect(february.endDate).toBe('1776-02-29');
    expect(february.windowDays).toBe(29);
    expect(naturalUnitDayCount(dateToDayIndex('1700-02-15'), 'month')).toBe(28);
    const april = getTimelineWindow(dateToDayIndex('1776-04-30'), 'month');
    expect(april.endDate).toBe('1776-04-30');
    expect(april.windowDays).toBe(30);
  });

  it('gives a single-day window and does not slide across the unit boundary', () => {
    const day = getTimelineWindow(dateToDayIndex('1776-07-04'), 'day');
    expect(day.startDate).toBe('1776-07-04');
    expect(day.endDate).toBe('1776-07-04');
    expect(day.windowDays).toBe(1);
    expect(getTimelineWindow(day.startDayIndex, 'day')).toEqual(day);
  });

  it('keeps the natural unit at the range maximum instead of a truncated sliding window', () => {
    const year = getTimelineWindow(MAX_DAY_INDEX, 'year');
    expect(year.startDate).toBe('2025-01-01');
    expect(year.endDate).toBe('2025-12-31');
    expect(year.windowDays).toBe(365);
    const month = getTimelineWindow(MAX_DAY_INDEX, 'month');
    expect(month.startDate).toBe('2025-12-01');
    expect(month.endDate).toBe('2025-12-31');
    expect(month.windowDays).toBe(31);
    const day = getTimelineWindow(MAX_DAY_INDEX, 'day');
    expect(day.startDate).toBe('2025-12-31');
    expect(day.endDate).toBe('2025-12-31');
    expect(day.windowDays).toBe(1);
  });

  it('formats Chinese dates and ISO day indexes using UTC arithmetic', () => {
    expect(formatIsoDateZh('1776-07-04')).toBe('1776年7月4日');
    expect(dateToDayIndex('1700-01-02') - dateToDayIndex('1700-01-01')).toBe(1);
    expect(dateToDayIndex('1777-01-01') - dateToDayIndex('1776-01-01')).toBe(366);
  });
});

describe('granularity snapping and preset jumps', () => {
  it('snaps year to Jan 1, month to day 1 and keeps the day for day granularity', () => {
    expect(snapIsoDateToNaturalUnit('1630-03-15', 'year')).toBe('1630-01-01');
    expect(snapIsoDateToNaturalUnit('1630-03-15', 'month')).toBe('1630-03-01');
    expect(snapIsoDateToNaturalUnit('1630-03-15', 'day')).toBe('1630-03-15');
    expect(snapDayIndexToNaturalUnit(dateToDayIndex('1630-03-15'), 'year')).toBe(dateToDayIndex('1630-01-01'));
    expect(snapDayIndexToNaturalUnit(dateToDayIndex('1630-03-15'), 'month')).toBe(dateToDayIndex('1630-03-01'));
  });

  it('clamps out-of-range slider dates before snapping', () => {
    expect(snapIsoDateToNaturalUnit('1599-12-31', 'year')).toBe('1600-01-01');
    expect(snapIsoDateToNaturalUnit('2026-07-04', 'year')).toBe('2025-01-01');
    expect(snapIsoDateToNaturalUnit('2026-07-04', 'month')).toBe('2025-12-01');
    expect(snapDayIndexToNaturalUnit(-999, 'year')).toBe(0);
    expect(snapDayIndexToNaturalUnit(MAX_DAY_INDEX + 999, 'day')).toBe(MAX_DAY_INDEX);
  });

  it('presets land on Jan 1 and keep the current natural unit at year/month/day', () => {
    for (const year of [1600, 1630, 1707, 1776, 1801, 1848, 1922, 2025]) {
      const anchor = presetDateForYear(year);
      expect(anchor).toBe(`${year}-01-01`);
      expect(getTimelineWindow(dateToDayIndex(anchor), 'year').startDate).toBe(`${year}-01-01`);
      expect(getTimelineWindow(dateToDayIndex(anchor), 'year').endDate).toBe(`${year}-12-31`);
      expect(getTimelineWindow(dateToDayIndex(anchor), 'month').endDate).toBe(`${year}-01-31`);
      expect(getTimelineWindow(dateToDayIndex(anchor), 'day')).toMatchObject({
        startDate: anchor,
        endDate: anchor,
        windowDays: 1,
      });
    }
  });

  it('keeps ArrowLeft/Right year stepping calendar-correct and clamped', () => {
    expect(shiftIsoDateByYears('1776-01-01', 1)).toBe('1777-01-01');
    expect(shiftIsoDateByYears('1776-01-01', -1)).toBe('1775-01-01');
    expect(shiftIsoDateByYears('1776-02-29', 1)).toBe('1777-02-28');
    expect(shiftIsoDateByYears('1600-01-01', -1)).toBe('1600-01-01');
    expect(shiftIsoDateByYears('2024-12-31', 1)).toBe('2025-12-31');
    expect(shiftIsoDateByYears('2025-06-01', 1)).toBe('2025-06-01');
  });
});

describe('continuous playback speed by chronological unit', () => {
  it('advances exactly one natural year per second at year 1x, including leaps', () => {
    expect(advanceFrames('1630-01-01', 1, 1, 'year').anchor).toBe('1631-01-01');
    expect(advanceFrames('1776-01-01', 1, 1, 'year').anchor).toBe('1777-01-01');
    expect(advanceFrames('1630-01-01', 1, 0.25, 'year').position)
      .toBeCloseTo(dateToDayIndex('1630-01-01') + 365 * 0.25, 5);
    expect(advanceFrames('1630-01-01', 1, 4, 'year').anchor).toBe('1634-01-01');
  });

  it('advances one natural month per second at month 1x and multiplies by 0.25x/4x', () => {
    expect(advanceFrames('1630-03-01', 1, 1, 'month').anchor).toBe('1630-04-01');
    expect(advanceFrames('1776-02-01', 1, 1, 'month').anchor).toBe('1776-03-01');
    expect(advanceFrames('1700-02-01', 1, 1, 'month').anchor).toBe('1700-03-01');
    expect(advanceFrames('1776-01-01', 1, 4, 'month').anchor).toBe('1776-05-01');
    expect(advanceFrames('1630-01-01', 1, 0.25, 'month').anchor).toBe('1630-01-08');
    expect(advanceFrames('1630-01-01', 1, 0.25, 'month').position)
      .toBeCloseTo(dateToDayIndex('1630-01-01') + 31 * 0.25, 5);
  });

  it('advances one day per second at day 1x and scales to 0.25x and 4x', () => {
    expect(advanceFrames('1776-07-04', 1, 1, 'day').anchor).toBe('1776-07-05');
    expect(advanceFrames('1776-07-04', 1, 4, 'day').anchor).toBe('1776-07-08');
    expect(advanceFrames('1776-07-04', 1, 0.25, 'day').anchor).toBe('1776-07-04');
    expect(advanceFrames('1776-07-04', 1, 0.25, 'day').position)
      .toBeCloseTo(dateToDayIndex('1776-07-04') + 0.25, 5);
  });

  it('caps a single deltaTime frame at 100ms, never accumulates, and stops at 2025-12-31 without wrapping', () => {
    const start = dateToDayIndex('1776-01-01');
    const capped = advanceTimelinePosition(start, 5, 1, 'year');
    const at100ms = advanceTimelinePosition(start, 0.1, 1, 'year');
    expect(capped).toBeCloseTo(at100ms, 8);
    expect(capped).toBeLessThan(start + 40);
    expect(advanceTimelinePosition(start, -1, 1, 'year')).toBe(start);
    expect(advanceTimelinePosition(start, Number.NaN, 1, 'year')).toBe(start);
    expect(capped).toBeLessThan(start + 40);
    let nearEnd = MAX_DAY_INDEX - 1;
    for (let frame = 0; frame < 3; frame += 1) {
      nearEnd = advanceTimelinePosition(nearEnd, 1, 4, 'day');
    }
    expect(nearEnd).toBe(MAX_DAY_INDEX);
    expect(advanceTimelinePosition(MAX_DAY_INDEX, 10, 4, 'year')).toBe(MAX_DAY_INDEX);
    expect(dayIndexToDate(MAX_DAY_INDEX)).toBe(MAX_DATE);
  });
});
