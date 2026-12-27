import { describe, expect, it } from 'vitest';
import { formatDateJumpLabel, parseSearchDate } from '../../src/lib/searchDateJump';

describe('unified global search date-jump parser', () => {
  it('recognizes pure ISO and Chinese year/month/day forms with the matching granularity', () => {
    expect(parseSearchDate('1776')).toMatchObject({ kind: 'jump', date: '1776-01-01', granularity: 'year', label: '1776 年', outOfRange: false });
    expect(parseSearchDate('1776年')).toMatchObject({ kind: 'jump', date: '1776-01-01', granularity: 'year', label: '1776 年' });
    expect(parseSearchDate('1776-07')).toMatchObject({ kind: 'jump', date: '1776-07-01', granularity: 'month', label: '1776 年 7 月' });
    expect(parseSearchDate('1776年7月')).toMatchObject({ kind: 'jump', date: '1776-07-01', granularity: 'month', label: '1776 年 7 月' });
    expect(parseSearchDate('1776-07-04')).toMatchObject({ kind: 'jump', date: '1776-07-04', granularity: 'day', label: '1776-07-04' });
    expect(parseSearchDate('1776年7月4日')).toMatchObject({ kind: 'jump', date: '1776-07-04', granularity: 'day', label: '1776-07-04' });
    expect(parseSearchDate('  1776 年 7 月 4 日  ')).toMatchObject({ kind: 'jump', date: '1776-07-04', granularity: 'day' });
    expect(parseSearchDate('1776-7-4')).toMatchObject({ kind: 'jump', date: '1776-07-04', granularity: 'day' });
  });

  it('keeps any extra text as normal search, including year-prefixed title queries', () => {
    expect(parseSearchDate('1807 Slave')).toEqual({ kind: 'none' });
    expect(parseSearchDate('1776 Independence')).toEqual({ kind: 'none' });
    expect(parseSearchDate('1776年7月4日 独立宣言')).toEqual({ kind: 'none' });
    expect(parseSearchDate('Boston Tea Party')).toEqual({ kind: 'none' });
    expect(parseSearchDate('')).toEqual({ kind: 'none' });
    expect(parseSearchDate('177')).toEqual({ kind: 'none' });
  });

  it('accepts the complete inclusive range and handles leap years', () => {
    expect(parseSearchDate('1600-01-01')).toMatchObject({ kind: 'jump', date: '1600-01-01', outOfRange: false });
    expect(parseSearchDate('2025-12-31')).toMatchObject({ kind: 'jump', date: '2025-12-31', outOfRange: false });
    expect(parseSearchDate('2000-02-29')).toMatchObject({ kind: 'jump', date: '2000-02-29', outOfRange: false });
    expect(parseSearchDate('1776-02-29')).toMatchObject({ kind: 'jump', date: '1776-02-29', outOfRange: false });
    expect(parseSearchDate('1775-02-29')).toMatchObject({ kind: 'invalid' });
    expect(parseSearchDate('1900-02-29')).toMatchObject({ kind: 'invalid' });
    expect(parseSearchDate('1776-04-31')).toMatchObject({ kind: 'invalid' });
    expect(parseSearchDate('1776-13')).toMatchObject({ kind: 'invalid' });
    expect(parseSearchDate('1776-00-10')).toMatchObject({ kind: 'invalid' });
    expect(parseSearchDate('1776-07-00')).toMatchObject({ kind: 'invalid' });
  });

  it('clamps out-of-range pure dates to the nearest supported boundary while preserving precision', () => {
    expect(parseSearchDate('1599')).toMatchObject({ kind: 'jump', date: '1600-01-01', granularity: 'year', label: '1600 年', outOfRange: true });
    expect(parseSearchDate('1599-12-31')).toMatchObject({ kind: 'jump', date: '1600-01-01', granularity: 'day', label: '1600-01-01', outOfRange: true });
    expect(parseSearchDate('1599年12月')).toMatchObject({ kind: 'jump', date: '1600-01-01', granularity: 'month', label: '1600 年 1 月', outOfRange: true });
    expect(parseSearchDate('2026')).toMatchObject({ kind: 'jump', date: '2025-12-31', granularity: 'year', label: '2025 年', outOfRange: true });
    expect(parseSearchDate('2026-02')).toMatchObject({ kind: 'jump', date: '2025-12-31', granularity: 'month', label: '2025 年 12 月', outOfRange: true });
    expect(parseSearchDate('2026-02-01')).toMatchObject({ kind: 'jump', date: '2025-12-31', granularity: 'day', label: '2025-12-31', outOfRange: true });
    expect(parseSearchDate('2025-12-32')).toMatchObject({ kind: 'invalid' });
    expect(parseSearchDate('9999-12-31')).toMatchObject({ kind: 'jump', date: '2025-12-31', outOfRange: true });
  });

  it('formats labels and reports exact invalid feedback', () => {
    expect(formatDateJumpLabel('1776-07-01', 'month')).toBe('1776 年 7 月');
    expect(formatDateJumpLabel('1776-07-04', 'day')).toBe('1776-07-04');
    expect(parseSearchDate('1776-02-30')).toEqual({ kind: 'invalid', raw: '1776-02-30', message: '日期无效，请检查该月天数' });
    expect(parseSearchDate('1776年13月')).toEqual({ kind: 'invalid', raw: '1776年13月', message: '月份无效，请输入 1–12 月' });
  });
});
