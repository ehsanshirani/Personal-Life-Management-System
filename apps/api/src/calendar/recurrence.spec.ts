import { describe, expect, it } from 'vitest';
import { nextDate, type Recurrence } from './recurrence.js';

const rule = (startOn: string, recurrence: Partial<Recurrence> | null) => ({
  startOn,
  recurrence: recurrence && {
    frequency: 'monthly' as const,
    interval: 1,
    calendar: 'jalali' as const,
    until: null,
    ...recurrence,
  },
});

describe('nextDate', () => {
  it('starts with the first date', () => {
    expect(nextDate(rule('2026-12-26', {}), null)).toBe('2026-12-26');
    expect(nextDate(rule('2026-12-26', null), null)).toBe('2026-12-26');
  });

  it('is over after something that happens once', () => {
    expect(nextDate(rule('2026-12-26', null), '2026-12-26')).toBeNull();
  });

  it('counts months in the calendar of the rule', () => {
    // 5 Dey and 5 Bahman 1405.
    expect(nextDate(rule('2026-12-26', {}), '2026-12-26')).toBe('2027-01-25');
    expect(
      nextDate(rule('2026-12-26', { calendar: 'gregorian' }), '2026-12-26'),
    ).toBe('2027-01-26');
  });

  it('comes back to the 31st after a shorter month', () => {
    const monthly = rule('2026-01-31', { calendar: 'gregorian' });
    expect(nextDate(monthly, '2026-01-31')).toBe('2026-02-28');
    expect(nextDate(monthly, '2026-02-28')).toBe('2026-03-31');
  });

  it('includes the last date and then ends', () => {
    const weekly = rule('2026-12-01', {
      frequency: 'weekly',
      until: '2026-12-08',
    });
    expect(nextDate(weekly, '2026-12-01')).toBe('2026-12-08');
    expect(nextDate(weekly, '2026-12-08')).toBeNull();
  });

  it('finds a date long after the first one', () => {
    const daily = rule('1990-01-01', { frequency: 'daily', interval: 2 });
    expect(nextDate(daily, '2026-12-28')).toBe('2026-12-30');
  });
});
