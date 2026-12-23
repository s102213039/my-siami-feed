import { describe, expect, it } from 'vitest';
import {
  formatTaipeiDate,
  formatTaipeiDateTime,
  formatTaipeiMonthDay,
  getTaipeiDateKey,
  getTodayTaipeiDateKey,
} from '@/lib/dates/taipei';

describe('Taipei dates', () => {
  it('uses the Taipei calendar day, not UTC', () => {
    expect(getTodayTaipeiDateKey()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(getTaipeiDateKey('2026-12-14T16:30:00Z')).toBe('2026-12-15');
    expect(getTaipeiDateKey(new Date('2026-12-14T16:30:00Z'))).toBe('2026-12-15');
    expect(getTaipeiDateKey('2026-12-15T00:30:00+08:00')).toBe('2026-12-15');
  });

  it('formats a month-day label from a date key', () => {
    expect(formatTaipeiMonthDay('2026-12-15')).toMatch(/12/);
    expect(formatTaipeiMonthDay('2026-12-15')).toMatch(/15/);
  });

  it('returns the original text when the timestamp is invalid', () => {
    expect(formatTaipeiDate('not-a-date')).toBe('not-a-date');
    expect(formatTaipeiDateTime('not-a-date')).toBe('not-a-date');
  });

  it('does not throw when the Taipei date key input is invalid', () => {
    expect(getTaipeiDateKey('not-a-date')).toBe('');
    expect(getTaipeiDateKey('')).toBe('');
    expect(getTaipeiDateKey(new Date('nope'))).toBe('');
    expect(formatTaipeiMonthDay('bad')).toBe('bad');
  });

  it('formats a valid timestamp in Taipei time', () => {
    expect(formatTaipeiDate('2026-12-14T16:30:00Z')).toMatch(/2026/);
    expect(formatTaipeiDate('2026-12-14T16:30:00Z')).toMatch(/15/);
    expect(formatTaipeiDateTime('2026-12-14T16:30:00Z')).toMatch(/00:30|上午 12:30|凌晨/);
  });
});
