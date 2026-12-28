import {
  addDays,
  addMonths,
  daysBetween,
  type IsoDate,
} from '../calendar/dates.js';
import { convertTimeZone } from '../calendar/time-zone.js';
import type { EventFields, ListEvents } from './events.schemas.js';

export interface Occurrence {
  startOn: IsoDate;
  endOn: IsoDate;
  /** Null for an all-day event. */
  startTime: string | null;
  endTime: string | null;
}

type Rule = Pick<EventFields, 'startOn' | 'endOn' | 'time' | 'recurrence'>;

const LONGEST_STEP_IN_DAYS = { daily: 1, weekly: 7, monthly: 31, yearly: 366 };

/** The occurrences that touch the range, in the time zone of the range. */
export function occurrencesIn(event: Rule, range: ListEvents): Occurrence[] {
  // Another time zone can move an occurrence by one day.
  const from = addDays(range.from, -1);
  const to = addDays(range.to, 1);

  return startDates(event, from, to)
    .map((startOn) => inZone(event, startOn, range.timeZone))
    .filter(({ startOn, endOn }) => startOn <= range.to && endOn >= range.from);
}

function startDates(event: Rule, from: IsoDate, to: IsoDate): IsoDate[] {
  const { startOn, recurrence } = event;
  if (!recurrence) return [startOn];

  const { frequency, interval } = recurrence;
  const earliest = addDays(from, -daysBetween(startOn, event.endOn));
  const until =
    recurrence.until && recurrence.until < to ? recurrence.until : to;

  // Skip what is certainly before the range. Steps are never longer than
  // this, so no occurrence inside the range is skipped.
  const step = LONGEST_STEP_IN_DAYS[frequency] * interval;
  let index = Math.max(0, Math.floor(daysBetween(startOn, earliest) / step));

  const dates: IsoDate[] = [];
  for (; ; index++) {
    // Always counted from the first date: a monthly event on the 31st comes
    // back to the 31st after a shorter month.
    const date = startOfOccurrence(startOn, recurrence, index * interval);
    if (date > until) return dates;
    if (date >= earliest) dates.push(date);
  }
}

function startOfOccurrence(
  startOn: IsoDate,
  { frequency, calendar }: NonNullable<Rule['recurrence']>,
  count: number,
): IsoDate {
  switch (frequency) {
    case 'daily':
      return addDays(startOn, count);
    case 'weekly':
      return addDays(startOn, count * 7);
    case 'monthly':
      return addMonths(startOn, count, calendar);
    case 'yearly':
      return addMonths(startOn, count * 12, calendar);
  }
}

function inZone(event: Rule, startOn: IsoDate, timeZone: string): Occurrence {
  const endOn = addDays(startOn, daysBetween(event.startOn, event.endOn));
  if (!event.time) return { startOn, endOn, startTime: null, endTime: null };

  const { zone } = event.time;
  const start = convertTimeZone(
    { date: startOn, time: event.time.start },
    zone,
    timeZone,
  );
  const end = convertTimeZone(
    { date: endOn, time: event.time.end },
    zone,
    timeZone,
  );
  return {
    startOn: start.date,
    endOn: end.date,
    startTime: start.time,
    endTime: end.time,
  };
}
