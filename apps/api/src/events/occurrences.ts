import { addDays, daysBetween, type IsoDate } from '../calendar/dates.js';
import { datesBetween } from '../calendar/recurrence.js';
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

/** The occurrences that touch the range, in the time zone of the range. */
export function occurrencesIn(event: Rule, range: ListEvents): Occurrence[] {
  // Another time zone can move an occurrence by one day.
  const from = addDays(range.from, -1);
  const to = addDays(range.to, 1);

  // It may have started before the range.
  const earliest = addDays(from, -daysBetween(event.startOn, event.endOn));

  return datesBetween(event, earliest, to)
    .map((startOn) => inZone(event, startOn, range.timeZone))
    .filter(({ startOn, endOn }) => startOn <= range.to && endOn >= range.from);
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
