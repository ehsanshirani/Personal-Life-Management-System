import { toJalaali } from 'jalaali-js';
import { describe, expect, it } from 'vitest';
import { addDays, addMonths, daysBetween } from './dates.js';

describe('dates', () => {
  it('counts days over a leap day', () => {
    expect(addDays('2028-02-28', 2)).toBe('2028-03-01');
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
  });

  it('adds Gregorian months and stops at the end of short months', () => {
    expect(addMonths('2026-01-31', 1, 'gregorian')).toBe('2026-02-28');
    expect(addMonths('2026-01-31', 2, 'gregorian')).toBe('2026-03-31');
    expect(addMonths('2028-02-29', 12, 'gregorian')).toBe('2029-02-28');
    expect(addMonths('2026-12-15', 1, 'gregorian')).toBe('2027-01-15');
  });

  it('adds Jalali months and stops at the end of short months', () => {
    // 31 Shahrivar 1405 to 30 Mehr 1405.
    expect(addMonths('2026-09-22', 1, 'jalali')).toBe('2026-10-22');
    // 1 Esfand 1405 to 1 Farvardin 1406.
    expect(addMonths('2027-02-20', 1, 'jalali')).toBe('2027-03-21');
    // 30 Esfand 1403, a leap year, to 29 Esfand 1404.
    expect(addMonths('2025-03-20', 12, 'jalali')).toBe('2026-03-20');
  });

  it('keeps Nowruz on 1 Farvardin over fifty years', () => {
    for (let years = 0; years <= 50; years++) {
      const date = addMonths('2026-03-21', years * 12, 'jalali');
      const [gy, gm, gd] = date.split('-').map(Number);
      expect(toJalaali(gy, gm, gd)).toEqual({ jy: 1405 + years, jm: 1, jd: 1 });
    }
  });
});
