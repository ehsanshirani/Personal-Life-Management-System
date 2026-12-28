import { and, eq, notInArray, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { reminders } from '../db/schema.js';

const DAY = 24 * 60;
const MAX_REMINDERS = 10;
export const MAX_DAYS_BEFORE = 30;

/** The reminders of an event or a task, as minutes before its start. */
export const reminderMinutes = z
  .array(
    z
      .number()
      .int()
      .min(1 - DAY)
      .max(MAX_DAYS_BEFORE * DAY),
  )
  .max(MAX_REMINDERS)
  .transform((values) => [...new Set(values)].sort((a, b) => a - b));

// Table names are written out, because Drizzle leaves them out of a select
// from one table, and "id" would then mean the id of the reminder.
export const minutesOfEvent = sql<
  number[]
>`array(select r.minutes_before from reminders r where r.event_id = events.id order by 1)`;
export const minutesOfTask = sql<
  number[]
>`array(select r.minutes_before from reminders r where r.task_id = tasks.id order by 1)`;
export const minutesOfPlanned = sql<
  number[]
>`array(select r.minutes_before from reminders r where r.planned_id = planned_transactions.id order by 1)`;

type Source = { ownerId: string } & (
  { eventId: string } | { taskId: string } | { plannedId: string }
);

/** Keeps the rows that do not change, so that dismissed ones stay dismissed. */
export async function saveReminders(
  db: Pick<NodePgDatabase, 'insert' | 'delete'>,
  source: Source,
  minutes: number[],
): Promise<void> {
  const ofSource =
    'eventId' in source
      ? eq(reminders.eventId, source.eventId)
      : 'taskId' in source
        ? eq(reminders.taskId, source.taskId)
        : eq(reminders.plannedId, source.plannedId);
  await db
    .delete(reminders)
    .where(and(ofSource, notInArray(reminders.minutesBefore, minutes)));
  if (minutes.length === 0) return;
  await db
    .insert(reminders)
    .values(minutes.map((minutesBefore) => ({ ...source, minutesBefore })))
    .onConflictDoNothing();
}
