import { isDeepStrictEqual } from 'node:util';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  eq,
  getTableColumns,
  gte,
  isNotNull,
  isNull,
  lte,
  or,
  sql,
} from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { addDays } from '../calendar/dates.js';
import { events } from '../db/schema.js';
import { minutesOfEvent, saveReminders } from '../reminders/reminder-rows.js';
import { fromRow, toColumns } from './event-row.js';
import type { CreateEvent, EventFields, ListEvents } from './events.schemas.js';
import { occurrencesIn } from './occurrences.js';

const columns = { ...getTableColumns(events), reminders: minutesOfEvent };

@Injectable()
export class EventsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findOccurrences(ownerId: string, range: ListEvents) {
    // Another time zone can move an occurrence by one day.
    const from = addDays(range.from, -1);
    const rows = await this.db
      .select(columns)
      .from(events)
      .where(
        and(
          eq(events.ownerId, ownerId),
          lte(events.startOn, addDays(range.to, 1)),
          or(
            gte(events.endOn, from),
            and(
              isNotNull(events.frequency),
              or(
                isNull(events.until),
                sql`${events.until} + (${events.endOn} - ${events.startOn}) >= ${from}`,
              ),
            ),
          ),
        ),
      );

    const found = rows.map(toEvent).map((event) => ({
      event,
      occurrences: occurrencesIn(event, range).map((occurrence) => ({
        eventId: event.id,
        ...occurrence,
      })),
    }));
    return {
      events: found
        .filter(({ occurrences }) => occurrences.length > 0)
        .map(({ event }) => event),
      occurrences: found
        .flatMap(({ occurrences }) => occurrences)
        .sort((a, b) => compare(sortKey(a), sortKey(b))),
    };
  }

  async findOne(ownerId: string, id: string) {
    const event = await this.read(this.db, ownerId, id);
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }

  create(ownerId: string, { id, ...fields }: CreateEvent) {
    return this.db.transaction(async (tx) => {
      const { reminders, ...event } = fields;
      const [created] = await tx
        .insert(events)
        .values({ ...toColumns(event), id, ownerId })
        .onConflictDoNothing({ target: events.id })
        .returning({ id: events.id });
      if (created) {
        await saveReminders(tx, { ownerId, eventId: created.id }, reminders);
        return { id: created.id, ...fields };
      }

      // The id was used before: a retry of the same request returns the stored event.
      const existing = await this.read(tx, ownerId, id!);
      if (!existing || !isDeepStrictEqual(existing, { id, ...fields })) {
        throw new ConflictException('A different event has this id');
      }
      return existing;
    });
  }

  replace(ownerId: string, id: string, fields: EventFields) {
    return this.db.transaction(async (tx) => {
      const { reminders, ...event } = fields;
      const updated = await tx
        .update(events)
        .set(toColumns(event))
        .where(this.ownedBy(ownerId, id))
        .returning({ id: events.id });
      if (updated.length === 0) throw new NotFoundException('Event not found');
      await saveReminders(tx, { ownerId, eventId: id }, reminders);
      return { id, ...fields };
    });
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const removed = await this.db
      .delete(events)
      .where(this.ownedBy(ownerId, id))
      .returning({ id: events.id });
    if (removed.length === 0) throw new NotFoundException('Event not found');
  }

  private async read(
    db: Pick<NodePgDatabase, 'select'>,
    ownerId: string,
    id: string,
  ) {
    const [row] = await db
      .select(columns)
      .from(events)
      .where(this.ownedBy(ownerId, id));
    return row && toEvent(row);
  }

  private ownedBy(ownerId: string, id: string) {
    return and(eq(events.ownerId, ownerId), eq(events.id, id));
  }
}

const toEvent = ({
  reminders,
  ...row
}: typeof events.$inferSelect & { reminders: number[] }) => ({
  ...fromRow(row),
  reminders,
});

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** By day, with all-day events before timed ones. */
const sortKey = (item: { startOn: string; startTime: string | null }) =>
  `${item.startOn} ${item.startTime ?? ''}`;
