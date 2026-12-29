import type { Recurrence } from '../calendar/recurrence.js';
import { nextDueOn } from './next-due.js';

const rule = (overrides: Partial<Recurrence>): Recurrence => ({
  frequency: 'monthly',
  interval: 1,
  calendar: 'gregorian',
  until: null,
  ...overrides,
});

/** The due dates that follow when each task is finished on time. */
function chain(startOn: string, recurrence: Recurrence, count: number) {
  const dates = [startOn];
  for (let index = 0; index < count; index++) {
    const last = dates[index];
    dates.push(nextDueOn({ startOn, recurrence }, last, last)!);
  }
  return dates.slice(1);
}

describe('nextDueOn', () => {
  const startOn = '2026-12-01';

  it('counts from the due date when the task is finished early or on time', () => {
    const weekly = {
      startOn,
      recurrence: rule({ frequency: 'weekly', interval: 2 }),
    };
    expect(nextDueOn(weekly, '2026-12-15', '2026-12-10')).toBe('2026-12-29');
    expect(nextDueOn(weekly, '2026-12-15', '2026-12-15')).toBe('2026-12-29');
  });

  it('skips missed dates, but not today', () => {
    const weekly = { startOn, recurrence: rule({ frequency: 'weekly' }) };
    expect(nextDueOn(weekly, startOn, '2026-12-28')).toBe('2026-12-29');
    expect(nextDueOn(weekly, startOn, '2026-12-29')).toBe('2026-12-29');
    expect(nextDueOn(weekly, startOn, '2026-12-30')).toBe('2027-01-05');
  });

  it('comes back to the day of the first date after a shorter month', () => {
    expect(chain('2027-01-31', rule({}), 3)).toEqual([
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
    ]);
    expect(chain('2027-01-29', rule({}), 2)).toEqual([
      '2027-02-28',
      '2027-03-29',
    ]);
    // 30 Dey 1405, then 30 Bahman, 29 Esfand, and 30 Farvardin 1406.
    expect(chain('2027-01-20', rule({ calendar: 'jalali' }), 3)).toEqual([
      '2027-02-19',
      '2027-03-20',
      '2027-04-19',
    ]);
  });

  it('comes back to the leap day', () => {
    // 30 Esfand 1403, then 29 Esfand of four years and 30 Esfand 1408.
    const jalali = rule({ frequency: 'yearly', calendar: 'jalali' });
    expect(chain('2025-03-20', jalali, 5)).toEqual([
      '2026-03-20',
      '2027-03-20',
      '2028-03-19',
      '2029-03-19',
      '2030-03-20',
    ]);
    expect(chain('2028-02-29', rule({ frequency: 'yearly' }), 4)).toEqual([
      '2029-02-28',
      '2030-02-28',
      '2031-02-28',
      '2032-02-29',
    ]);
  });

  it('is null after the last date', () => {
    const monthly = {
      startOn: '2027-01-31',
      recurrence: rule({ until: '2027-03-31' }),
    };
    expect(nextDueOn(monthly, '2027-02-28', '2027-03-01')).toBe('2027-03-31');
    expect(nextDueOn(monthly, '2027-03-31', '2027-03-01')).toBeNull();
    expect(nextDueOn(monthly, '2027-02-28', '2027-04-01')).toBeNull();
  });
});
