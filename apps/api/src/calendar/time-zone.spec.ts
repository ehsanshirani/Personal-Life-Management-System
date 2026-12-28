import { describe, expect, it } from 'vitest';
import { convertTimeZone, isTimeZone } from './time-zone.js';

const convert = (date: string, time: string, from: string, to: string) => {
  const result = convertTimeZone({ date, time }, from, to);
  return `${result.date} ${result.time}`;
};

describe('convertTimeZone', () => {
  it.each([
    ['2026-12-28', '23:30', 'Asia/Tehran', 'UTC', '2026-12-28 20:00'],
    ['2026-12-28', '20:30', 'UTC', 'Asia/Tehran', '2026-12-29 00:00'],
    ['2026-01-10', '10:00', 'Europe/Berlin', 'Asia/Tehran', '2026-01-10 12:30'],
    ['2026-07-10', '10:00', 'Europe/Berlin', 'Asia/Tehran', '2026-07-10 11:30'],
    // Iran still had summer time in 2022.
    ['2022-07-10', '12:00', 'Asia/Tehran', 'UTC', '2022-07-10 07:30'],
  ])('converts %s %s from %s to %s', (date, time, from, to, expected) => {
    expect(convert(date, time, from, to)).toBe(expected);
  });

  it('is exact on both sides of a clock change', () => {
    const berlin = (date: string, time: string) =>
      convert(date, time, 'Europe/Berlin', 'UTC');
    expect(berlin('2026-03-29', '01:59')).toBe('2026-03-29 00:59');
    expect(berlin('2026-03-29', '03:00')).toBe('2026-03-29 01:00');
    // Skipped on this day, so it means 03:30.
    expect(berlin('2026-03-29', '02:30')).toBe('2026-03-29 01:30');
    // Happens twice on this day: the first one.
    expect(berlin('2026-10-25', '02:30')).toBe('2026-10-25 00:30');
    expect(berlin('2026-10-25', '03:00')).toBe('2026-10-25 02:00');
  });

  it('knows which zones exist', () => {
    expect(isTimeZone('Asia/Tehran')).toBe(true);
    expect(isTimeZone('Asia/Nowhere')).toBe(false);
  });
});
