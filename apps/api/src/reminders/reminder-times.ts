import { addDays } from '../calendar/dates.js';
import { toInstant } from '../calendar/time-zone.js';
import type { Occurrence } from '../events/occurrences.js';

/** How long a missed reminder stays, and how far ahead the next one is shown. */
export const WINDOW_IN_DAYS = 30;

const MINUTE = 60_000;
const DAY = 86_400_000;

export interface ReminderRule {
  minutesBefore: number;
  dismissedThrough: Date | null;
  createdAt: Date;
}

export interface ReminderTime {
  remindAt: Date;
  occurrence: Occurrence;
}

/**
 * The latest time that has come and is not dismissed, and the next one.
 * Occurrences must be sorted.
 */
export function reminderTimes(
  rule: ReminderRule,
  occurrences: Occurrence[],
  timeZone: string,
  now: Date,
): { due?: ReminderTime; next?: ReminderTime } {
  const times = occurrences.map((occurrence) => ({
    occurrence,
    remindAt: new Date(remindAt(occurrence, rule.minutesBefore, timeZone)),
  }));
  const earliest = now.getTime() - WINDOW_IN_DAYS * DAY;
  const latest = now.getTime() + WINDOW_IN_DAYS * DAY;

  return {
    due: times.findLast(
      ({ remindAt, occurrence }) =>
        remindAt <= now &&
        remindAt.getTime() >= earliest &&
        (!rule.dismissedThrough || remindAt > rule.dismissedThrough) &&
        // Not for what was already over when the user added the reminder.
        endOf(occurrence, timeZone) > rule.createdAt.getTime(),
    ),
    next: times.find(
      ({ remindAt }) => remindAt > now && remindAt.getTime() <= latest,
    ),
  };
}

function remindAt(
  { startOn, startTime }: Occurrence,
  minutesBefore: number,
  timeZone: string,
): number {
  if (startTime) {
    const start = toInstant({ date: startOn, time: startTime }, timeZone);
    return start - minutesBefore * MINUTE;
  }
  // Counted on the clock: 09:00 stays 09:00 on days when the clocks change.
  const wall = Date.parse(`${startOn}T00:00:00Z`) - minutesBefore * MINUTE;
  const [date, time] = new Date(wall).toISOString().split('T');
  return toInstant({ date, time: time.slice(0, 5) }, timeZone);
}

function endOf({ endOn, endTime }: Occurrence, timeZone: string): number {
  return endTime
    ? toInstant({ date: endOn, time: endTime }, timeZone)
    : toInstant({ date: addDays(endOn, 1), time: '00:00' }, timeZone);
}
