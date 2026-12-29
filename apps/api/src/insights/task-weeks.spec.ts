import { countByWeek, weeksUntil } from './task-weeks.js';

describe('weeksUntil', () => {
  it('ends with the week of the date, from Saturday to Friday', () => {
    const last = { from: '2026-12-26', to: '2027-01-01' };
    expect(weeksUntil('2026-12-26', 1)).toEqual([last]);
    expect(weeksUntil('2026-12-29', 1)).toEqual([last]);
    expect(weeksUntil('2027-01-01', 2)).toEqual([
      { from: '2026-12-19', to: '2026-12-25' },
      last,
    ]);
  });

  it('works before the year 2000', () => {
    expect(weeksUntil('1999-12-31', 1)).toEqual([
      { from: '1999-12-25', to: '1999-12-31' },
    ]);
  });
});

describe('countByWeek', () => {
  const weeks = weeksUntil('2027-01-01', 2);
  const done = (completedAt: string, dueOn: string | null = null) => ({
    completedAt: new Date(completedAt),
    dueOn,
  });
  const counts = (tasks: ReturnType<typeof done>[], timeZone: string) =>
    countByWeek(weeks, tasks, timeZone).map(({ completed, late }) => [
      completed,
      late,
    ]);

  it('uses the date in the zone of the user', () => {
    // Friday 23:59 and Saturday 00:00 in Tehran.
    const tasks = [done('2026-12-25T20:29:59Z'), done('2026-12-25T20:30:00Z')];
    expect(counts(tasks, 'Asia/Tehran')).toEqual([
      [1, 0],
      [1, 0],
    ]);
    expect(counts(tasks, 'UTC')).toEqual([
      [2, 0],
      [0, 0],
    ]);
    expect(counts(tasks, '+03:30')).toEqual(counts(tasks, 'Asia/Tehran'));
  });

  it('is late only after the due date is over', () => {
    const tasks = [
      done('2026-12-28T20:00:00Z', '2026-12-28'),
      done('2026-12-28T21:00:00Z', '2026-12-28'),
      done('2026-12-28T21:00:00Z'),
    ];
    expect(counts(tasks, 'Asia/Tehran')).toEqual([
      [0, 0],
      [3, 1],
    ]);
  });
});
