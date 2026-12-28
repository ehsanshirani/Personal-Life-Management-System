import type { z } from 'zod';
import { addDays, addMonths, daysBetween, type IsoDate } from './dates.js';
import type { recurrenceSchema } from './recurrence.schema.js';

export type Recurrence = z.infer<typeof recurrenceSchema>;

export interface DateRule {
  startOn: IsoDate;
  /** Null for something that happens once. */
  recurrence: Recurrence | null;
}

const LONGEST_STEP_IN_DAYS = { daily: 1, weekly: 7, monthly: 31, yearly: 366 };

/** The dates of the rule from the given one on. Endless without a last date. */
export function* datesFrom(
  { startOn, recurrence }: DateRule,
  earliest: IsoDate,
): Generator<IsoDate, void> {
  if (!recurrence) {
    if (startOn >= earliest) yield startOn;
    return;
  }
  const { frequency, interval, until } = recurrence;

  // Skip what is certainly too early. Steps are never longer than this, so no
  // later date is skipped.
  const step = LONGEST_STEP_IN_DAYS[frequency] * interval;
  let index = Math.max(0, Math.floor(daysBetween(startOn, earliest) / step));

  for (; ; index++) {
    // Always counted from the first date: a monthly rule on the 31st comes
    // back to the 31st after a shorter month.
    const date = dateAt(startOn, recurrence, index * interval);
    if (until && date > until) return;
    if (date >= earliest) yield date;
  }
}

export function datesBetween(
  rule: DateRule,
  from: IsoDate,
  to: IsoDate,
): IsoDate[] {
  const dates: IsoDate[] = [];
  for (const date of datesFrom(rule, from)) {
    if (date > to) break;
    dates.push(date);
  }
  return dates;
}

/** The first date after the given one, or the first of all without it. */
export function nextDate(
  rule: DateRule,
  after: IsoDate | null,
): IsoDate | null {
  const earliest = after === null ? rule.startOn : addDays(after, 1);
  return datesFrom(rule, earliest).next().value ?? null;
}

function dateAt(
  startOn: IsoDate,
  { frequency, calendar }: Recurrence,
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

export function recurrenceToColumns(recurrence: Recurrence | null) {
  return {
    frequency: recurrence?.frequency ?? null,
    interval: recurrence?.interval ?? null,
    calendar: recurrence?.calendar ?? null,
    until: recurrence?.until ?? null,
  };
}

type RecurrenceRow = {
  [Key in keyof Recurrence]: Recurrence[Key] | null;
};

/** The checks of the tables guarantee that the rule is complete or empty. */
export function recurrenceFromRow(row: RecurrenceRow): Recurrence | null {
  return row.frequency
    ? {
        frequency: row.frequency,
        interval: row.interval!,
        calendar: row.calendar!,
        until: row.until,
      }
    : null;
}
