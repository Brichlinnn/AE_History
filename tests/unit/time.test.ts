import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DATE,
  DEFAULT_DAY_INDEX,
  GRANULARITY_WINDOW_DAYS,
  MAX_DATE,
  MAX_DAY_INDEX,
  MIN_DATE,
  PRESET_YEARS,
  SPEED_OPTIONS,
  TOTAL_DAYS,
  clampDayIndex,
  dateRangeText,
  dateToDayIndex,
  dayIndexToDate,
  formatIsoDateZh,
  getTimelineWindow,
  isValidIsoDate,
  presetDateForYear,
  shiftIsoDateByYears,
} from '../../src/lib/time';

describe('timeline constants and date conversion', () => {
  it('exposes the required range, default year, presets, speeds and granularities', () => {
    expect(MIN_DATE).toBe('1600-01-01');
    expect(MAX_DATE).toBe('2025-12-31');
    expect(DEFAULT_DATE).toBe('1700-01-01');
    expect(PRESET_YEARS).toEqual([1600, 1707, 1776, 1801, 1815, 1861, 1865, 1914, 1939, 1945, 1963, 2001, 2025]);
    expect(SPEED_OPTIONS).toEqual([0.25, 1, 4]);
    expect(GRANULARITY_WINDOW_DAYS).toEqual({ year: 365, month: 30, day: 1 });
    expect(presetDateForYear(1776)).toBe('1776-01-01');
  });

  it('round-trips ISO dates at both boundaries and across leap years', () => {
    expect(dayIndexToDate(0)).toBe('1600-01-01');
    expect(dayIndexToDate(MAX_DAY_INDEX)).toBe('2025-12-31');
    expect(TOTAL_DAYS).toBe(MAX_DAY_INDEX + 1);
    expect(dayIndexToDate(DEFAULT_DAY_INDEX)).toBe('1700-01-01');
    for (const date of ['1600-02-29', '1700-03-01', '1776-07-04', '1900-01-01', '2000-02-29', '2025-12-31']) {
      expect(dayIndexToDate(dateToDayIndex(date))).toBe(date);
    }
  });

  it('validates real Gregorian dates', () => {
    expect(isValidIsoDate('1776-02-29')).toBe(true);
    expect(isValidIsoDate('1700-02-29')).toBe(false);
    expect(isValidIsoDate('2025-12-31')).toBe(true);
    expect(isValidIsoDate('2025-13-01')).toBe(false);
    expect(isValidIsoDate('1776-7-4')).toBe(false);
  });

  it('clamps day indexes safely', () => {
    expect(clampDayIndex(-99)).toBe(0);
    expect(clampDayIndex(MAX_DAY_INDEX + 100)).toBe(MAX_DAY_INDEX);
    expect(clampDayIndex(Number.NaN)).toBe(0);
    expect(clampDayIndex(1700.6)).toBe(1701);
  });
});

describe('timeline windows', () => {
  it('freezes the default 365-day window at 1700-01-01 to 1700-12-31', () => {
    const window = getTimelineWindow(dateToDayIndex('1700-01-01'), 'year');
    expect(window.startDate).toBe('1700-01-01');
    expect(window.endDate).toBe('1700-12-31');
    expect(window.windowDays).toBe(365);
    expect(dateRangeText(window.startDate, window.endDate)).toBe('1700-01-01 至 1700-12-31');
  });

  it('uses inclusive 365/30/1-day windows', () => {
    const start = dateToDayIndex('1776-01-01');
    const yearWindow = getTimelineWindow(start, 'year');
    expect(yearWindow.endDate).toBe('1776-12-30'); // leap year makes the 365th day Dec 30
    expect(yearWindow.windowDays).toBe(365);
    const monthWindow = getTimelineWindow(start, 'month');
    expect(monthWindow.startDate).toBe('1776-01-01');
    expect(monthWindow.endDate).toBe('1776-01-30');
    expect(monthWindow.windowDays).toBe(30);
    const dayWindow = getTimelineWindow(start, 'day');
    expect(dayWindow.startDate).toBe('1776-01-01');
    expect(dayWindow.endDate).toBe('1776-01-01');
    expect(dayWindow.windowDays).toBe(1);
  });

  it('clamps window ends at 2025-12-31 and reports the shorter real window', () => {
    const lastDay = getTimelineWindow(MAX_DAY_INDEX, 'year');
    expect(lastDay.startDate).toBe('2025-12-31');
    expect(lastDay.endDate).toBe('2025-12-31');
    expect(lastDay.windowDays).toBe(1);
    const nearEnd = getTimelineWindow(MAX_DAY_INDEX - 10, 'year');
    expect(nearEnd.endDate).toBe('2025-12-31');
    expect(nearEnd.windowDays).toBe(11);
  });

  it('formats Chinese dates and ISO day indexes', () => {
    expect(formatIsoDateZh('1776-07-04')).toBe('1776年7月4日');
    expect(dateToDayIndex('1700-01-02') - dateToDayIndex('1700-01-01')).toBe(1);
    expect(dateToDayIndex('1777-01-01') - dateToDayIndex('1776-01-01')).toBe(366);
  });
});

describe('year stepping', () => {
  it('moves by calendar year and clamps within the supported range', () => {
    expect(shiftIsoDateByYears('1776-01-01', 1)).toBe('1777-01-01');
    expect(shiftIsoDateByYears('1776-01-01', -1)).toBe('1775-01-01');
    expect(shiftIsoDateByYears('1776-02-29', 1)).toBe('1777-02-28');
    expect(shiftIsoDateByYears('1600-01-01', -1)).toBe('1600-01-01');
    expect(shiftIsoDateByYears('2024-12-31', 1)).toBe('2025-12-31');
    expect(shiftIsoDateByYears('2025-06-01', 1)).toBe('2025-06-01');
  });
});
