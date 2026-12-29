import { addDays, daysBetween, type IsoDate } from '../calendar/dates.js';
import { convertTimeZone } from '../calendar/time-zone.js';

const A_SATURDAY = '2000-01-01';

export interface Week {
  from: IsoDate;
  to: IsoDate;
}

export interface CompletedTask {
  completedAt: Date | null;
  dueOn: IsoDate | null;
}

/** Weeks from Saturday to Friday, oldest first. The last one contains the date. */
export function weeksUntil(date: IsoDate, count: number): Week[] {
  // Twice the remainder, because it is negative for an earlier date.
  const weekday = ((daysBetween(A_SATURDAY, date) % 7) + 7) % 7;
  return Array.from({ length: count }, (_, index) => {
    const from = addDays(date, (index - count + 1) * 7 - weekday);
    return { from, to: addDays(from, 6) };
  });
}

/** Converted here, because PostgreSQL reads some zones, such as +03:30, differently. */
function dateIn(instant: Date, timeZone: string): IsoDate {
  const iso = instant.toISOString();
  const utc = { date: iso.slice(0, 10), time: iso.slice(11, 16) };
  return convertTimeZone(utc, 'UTC', timeZone).date;
}

/** A task is late when it was completed after its due date. */
export function countByWeek(
  weeks: Week[],
  tasks: CompletedTask[],
  timeZone: string,
) {
  const completed = tasks.map(({ completedAt, dueOn }) => {
    const date = dateIn(completedAt!, timeZone);
    return { date, isLate: dueOn !== null && date > dueOn };
  });
  return weeks.map((week) => {
    const inWeek = completed.filter(
      ({ date }) => date >= week.from && date <= week.to,
    );
    return {
      ...week,
      completed: inWeek.length,
      late: inWeek.filter(({ isLate }) => isLate).length,
    };
  });
}
