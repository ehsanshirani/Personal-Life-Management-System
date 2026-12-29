import { addDays, type IsoDate } from '../calendar/dates.js';
import { nextDate, type DateRule } from '../calendar/recurrence.js';

/**
 * The first date of the rule after the due date that is not before today, so
 * missed dates are skipped. Null when the rule is over.
 */
export function nextDueOn(
  rule: DateRule,
  dueOn: IsoDate,
  today: IsoDate,
): IsoDate | null {
  return nextDate(rule, today > dueOn ? addDays(today, -1) : dueOn);
}
