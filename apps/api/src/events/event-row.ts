import type { events } from '../db/schema.js';
import type { EventFields } from './events.schemas.js';

type EventRow = typeof events.$inferSelect;
type RowFields = Omit<EventFields, 'reminders'>;

export function toColumns({ time, recurrence, ...fields }: RowFields) {
  return {
    ...fields,
    startTime: time?.start ?? null,
    endTime: time?.end ?? null,
    timeZone: time?.zone ?? null,
    frequency: recurrence?.frequency ?? null,
    interval: recurrence?.interval ?? null,
    calendar: recurrence?.calendar ?? null,
    until: recurrence?.until ?? null,
  };
}

/** The table's checks guarantee that each group is complete or empty. */
export function fromRow(row: EventRow): RowFields & { id: string } {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    startOn: row.startOn,
    endOn: row.endOn,
    time: row.startTime
      ? {
          start: row.startTime.slice(0, 5),
          end: row.endTime!.slice(0, 5),
          zone: row.timeZone!,
        }
      : null,
    recurrence: row.frequency
      ? {
          frequency: row.frequency,
          interval: row.interval!,
          calendar: row.calendar!,
          until: row.until,
        }
      : null,
  };
}
