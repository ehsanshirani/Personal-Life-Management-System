import { describe, expect, it } from 'vitest';
import type { EventFields } from './events.schemas.js';
import { occurrencesIn } from './occurrences.js';

const TEHRAN = 'Asia/Tehran';

type Recurrence = NonNullable<EventFields['recurrence']>;

const event = (
  startOn: string,
  recurrence: Partial<Recurrence> | null = null,
  rest: Partial<EventFields> = {},
) => ({
  startOn,
  endOn: startOn,
  time: null,
  recurrence: recurrence && {
    frequency: 'daily' as const,
    interval: 1,
    calendar: 'jalali' as const,
    until: null,
    ...recurrence,
  },
  ...rest,
});

const starts = (
  rule: ReturnType<typeof event>,
  from: string,
  to: string,
  timeZone = TEHRAN,
) => occurrencesIn(rule, { from, to, timeZone }).map((item) => item.startOn);

describe('occurrencesIn', () => {
  it('finds a single event only in ranges that it touches', () => {
    const trip = event('2026-12-28', null, { endOn: '2026-12-30' });
    expect(starts(trip, '2026-12-30', '2027-01-10')).toEqual(['2026-12-28']);
    expect(starts(trip, '2026-12-31', '2027-01-10')).toEqual([]);
    expect(starts(trip, '2026-12-01', '2026-12-27')).toEqual([]);
  });

  it('keeps the interval when the range starts much later', () => {
    const rule = event('2020-01-01', { frequency: 'weekly', interval: 2 });
    expect(starts(rule, '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-09',
      '2026-12-23',
    ]);
  });

  it('never starts before the first date or after the last one', () => {
    const rule = event('2026-12-28', { until: '2026-12-30' });
    expect(starts(rule, '2026-12-01', '2027-01-31')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
    ]);
  });

  it('repeats monthly in the calendar of the rule', () => {
    // 1 Dey 1405 is 22 December 2026.
    const jalali = event('2026-12-22', { frequency: 'monthly' });
    expect(starts(jalali, '2027-01-01', '2027-04-30')).toEqual([
      '2027-01-21',
      '2027-02-20',
      '2027-03-21',
      '2027-04-21',
    ]);
    const gregorian = event('2026-12-22', {
      frequency: 'monthly',
      calendar: 'gregorian',
    });
    expect(starts(gregorian, '2027-01-01', '2027-02-28')).toEqual([
      '2027-01-22',
      '2027-02-22',
    ]);
  });

  it('comes back to the 31st after a shorter month', () => {
    const rule = event('2026-01-31', {
      frequency: 'monthly',
      calendar: 'gregorian',
    });
    expect(starts(rule, '2026-02-01', '2026-04-30')).toEqual([
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ]);
  });

  it('puts a leap-day birthday on the last day of Esfand in other years', () => {
    // 30 Esfand 1403. The next leap year is 1408.
    const rule = event('2025-03-20', { frequency: 'yearly' });
    expect(starts(rule, '2025-06-01', '2026-05-31')).toEqual(['2026-03-20']);
    expect(starts(rule, '2030-01-01', '2030-12-31')).toEqual(['2030-03-20']);
  });

  it('gives the same result for one long range and many short ones', () => {
    const rules = [
      event('2015-03-05', { interval: 3 }, { endOn: '2015-03-09' }),
      event('2015-03-05', { frequency: 'weekly', interval: 5 }),
      event('2015-03-05', { frequency: 'monthly', interval: 7 }),
      event('1950-01-31', { frequency: 'monthly', calendar: 'gregorian' }),
      event('1950-03-20', { frequency: 'yearly', interval: 2 }),
    ];
    for (const rule of rules) {
      const inYear = new Set(starts(rule, '2026-01-01', '2026-12-31'));
      const byDay = new Set<string>();
      for (let day = 0; day < 365; day++) {
        const date = new Date(Date.UTC(2026, 0, 1 + day))
          .toISOString()
          .slice(0, 10);
        starts(rule, date, date).forEach((start) => byDay.add(start));
      }
      expect(byDay).toEqual(inYear);
    }
  });

  it('shows a timed event in the time zone of the user', () => {
    const meeting = event('2026-12-28', null, {
      time: { start: '23:00', end: '23:30', zone: 'Europe/Berlin' },
    });
    const range = { from: '2026-12-29', to: '2026-12-29', timeZone: TEHRAN };
    expect(occurrencesIn(meeting, range)).toEqual([
      {
        startOn: '2026-12-29',
        endOn: '2026-12-29',
        startTime: '01:30',
        endTime: '02:00',
      },
    ]);
    expect(starts(meeting, '2026-12-28', '2026-12-28')).toEqual([]);
  });

  it('keeps the local time of a repeated event when clocks change', () => {
    const rule = event(
      '2026-03-28',
      { until: '2026-03-29' },
      { time: { start: '10:00', end: '11:00', zone: 'Europe/Berlin' } },
    );
    const range = { from: '2026-03-28', to: '2026-03-29' };
    const times = (timeZone: string) =>
      occurrencesIn(rule, { ...range, timeZone }).map((item) => item.startTime);
    expect(times('Europe/Berlin')).toEqual(['10:00', '10:00']);
    expect(times(TEHRAN)).toEqual(['12:30', '11:30']);
  });

  it('does not move all-day events to another time zone', () => {
    const rule = event('2026-12-28');
    for (const zone of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
      expect(starts(rule, '2026-12-28', '2026-12-28', zone)).toHaveLength(1);
      expect(starts(rule, '2026-12-27', '2026-12-27', zone)).toEqual([]);
    }
  });
});
