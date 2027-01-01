import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { addDays } from '../calendar/dates.js';
import { datesBetween, recurrenceFromRow } from '../calendar/recurrence.js';
import { events, plannedTransactions, reminders, tasks } from '../db/schema.js';
import { fromRow } from '../events/event-row.js';
import { occurrencesIn, type Occurrence } from '../events/occurrences.js';
import { MAX_DAYS_BEFORE } from './reminder-rows.js';
import {
  reminderTimes,
  WINDOW_IN_DAYS,
  type ReminderTime,
} from './reminder-times.js';
import type { ListReminders } from './reminders.schemas.js';

interface Source {
  reminder: typeof reminders.$inferSelect;
  source: { type: 'event' | 'task' | 'planned'; id: string; title: string };
  occurrences: Occurrence[];
}

@Injectable()
export class RemindersService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findAll(
    ownerId: string,
    { timeZone }: ListReminders,
    now = new Date(),
  ) {
    const sources = (
      await Promise.all([
        this.ofEvents(ownerId, now, timeZone),
        this.ofTasks(ownerId),
        this.ofPlanned(ownerId, now),
      ])
    ).flat();

    const found = sources.map(({ reminder, source, occurrences }) => {
      const { due, next } = reminderTimes(reminder, occurrences, timeZone, now);
      const describe = (time: ReminderTime) => ({
        id: reminder.id,
        minutesBefore: reminder.minutesBefore,
        remindAt: time.remindAt.toISOString(),
        source,
        ...time.occurrence,
      });
      return { due: due && describe(due), next: next && describe(next) };
    });
    const byTime = (a: { remindAt: string }, b: { remindAt: string }) =>
      a.remindAt < b.remindAt ? -1 : a.remindAt > b.remindAt ? 1 : 0;

    return {
      due: found
        .map(({ due }) => due)
        .filter((item) => item !== undefined)
        .sort((a, b) => byTime(b, a)),
      upcoming: found
        .map(({ next }) => next)
        .filter((item) => item !== undefined)
        .sort(byTime),
    };
  }

  async dismiss(ownerId: string, id: string, through: string): Promise<void> {
    if (new Date(through) > new Date()) {
      throw new BadRequestException('through must not be in the future');
    }
    const updated = await this.db
      .update(reminders)
      .set({
        // Two devices may answer in any order. NULL is ignored by greatest().
        dismissedThrough: sql`greatest(${reminders.dismissedThrough}, ${through}::timestamptz)`,
      })
      .where(and(eq(reminders.ownerId, ownerId), eq(reminders.id, id)))
      .returning({ id: reminders.id });
    if (updated.length === 0) throw new NotFoundException('Reminder not found');
  }

  private async ofEvents(
    ownerId: string,
    now: Date,
    timeZone: string,
  ): Promise<Source[]> {
    const rows = await this.db
      .select({ reminder: reminders, event: events })
      .from(reminders)
      .innerJoin(events, eq(events.id, reminders.eventId))
      .where(eq(reminders.ownerId, ownerId));

    const range = { ...datesAround(now), timeZone };
    return rows.map(({ reminder, event }) => ({
      reminder,
      source: { type: 'event', id: event.id, title: event.title },
      occurrences: occurrencesIn(fromRow(event), range),
    }));
  }

  /** A task is remembered by its due date, and only while it is open. */
  private async ofTasks(ownerId: string): Promise<Source[]> {
    const rows = await this.db
      .select({ reminder: reminders, task: tasks })
      .from(reminders)
      .innerJoin(tasks, eq(tasks.id, reminders.taskId))
      .where(
        and(
          eq(reminders.ownerId, ownerId),
          inArray(tasks.status, ['todo', 'in_progress']),
          isNotNull(tasks.dueOn),
        ),
      );
    return rows.map(({ reminder, task }) => ({
      reminder,
      source: { type: 'task', id: task.id, title: task.title },
      occurrences: [onDay(task.dueOn!)],
    }));
  }

  /** Only for due dates that are neither recorded nor skipped. */
  private async ofPlanned(ownerId: string, now: Date): Promise<Source[]> {
    const rows = await this.db
      .select({ reminder: reminders, planned: plannedTransactions })
      .from(reminders)
      .innerJoin(
        plannedTransactions,
        eq(plannedTransactions.id, reminders.plannedId),
      )
      .where(eq(reminders.ownerId, ownerId));

    const { from, to } = datesAround(now);
    return rows.map(({ reminder, planned }) => {
      const { id, title, startOn, settledThrough } = planned;
      const rule = { startOn, recurrence: recurrenceFromRow(planned) };
      const open = settledThrough ? addDays(settledThrough, 1) : from;
      return {
        reminder,
        source: { type: 'planned', id, title },
        occurrences: datesBetween(rule, open > from ? open : from, to).map(
          onDay,
        ),
      };
    });
  }
}

/** Every date whose reminder can be shown now, in any time zone. */
function datesAround(now: Date) {
  const today = now.toISOString().slice(0, 10);
  return {
    from: addDays(today, -WINDOW_IN_DAYS - 2),
    to: addDays(today, WINDOW_IN_DAYS + MAX_DAYS_BEFORE + 1),
  };
}

const onDay = (date: string): Occurrence => ({
  startOn: date,
  endOn: date,
  startTime: null,
  endTime: null,
});
