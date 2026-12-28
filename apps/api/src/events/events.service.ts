import { isDeepStrictEqual } from 'node:util';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gte, isNotNull, isNull, lte, or, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { addDays } from '../calendar/dates.js';
import { events } from '../db/schema.js';
import type { CreateEvent, EventFields, ListEvents } from './events.schemas.js';
import { occurrencesIn } from './occurrences.js';

type EventRow = typeof events.$inferSelect;

@Injectable()
export class EventsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findOccurrences(ownerId: string, range: ListEvents) {
    // Another time zone can move an occurrence by one day.
    const from = addDays(range.from, -1);
    const rows = await this.db
      .select()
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
    const [row] = await this.db
      .select()
      .from(events)
      .where(this.ownedBy(ownerId, id));
    if (!row) throw new NotFoundException('Event not found');
    return toEvent(row);
  }

  async create(ownerId: string, { id, ...fields }: CreateEvent) {
    const [created] = await this.db
      .insert(events)
      .values({ ...toColumns(fields), id, ownerId })
      .onConflictDoNothing({ target: events.id })
      .returning();
    if (created) return toEvent(created);

    // The id was used before: a retry of the same request returns the stored row.
    const [existing] = await this.db
      .select()
      .from(events)
      .where(this.ownedBy(ownerId, id!));
    if (!existing || !isDeepStrictEqual(toEvent(existing), { id, ...fields })) {
      throw new ConflictException('A different event has this id');
    }
    return toEvent(existing);
  }

  async replace(ownerId: string, id: string, fields: EventFields) {
    const [updated] = await this.db
      .update(events)
      .set(toColumns(fields))
      .where(this.ownedBy(ownerId, id))
      .returning();
    if (!updated) throw new NotFoundException('Event not found');
    return toEvent(updated);
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const removed = await this.db
      .delete(events)
      .where(this.ownedBy(ownerId, id))
      .returning({ id: events.id });
    if (removed.length === 0) throw new NotFoundException('Event not found');
  }

  private ownedBy(ownerId: string, id: string) {
    return and(eq(events.ownerId, ownerId), eq(events.id, id));
  }
}

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** By day, with all-day events before timed ones. */
const sortKey = (item: { startOn: string; startTime: string | null }) =>
  `${item.startOn} ${item.startTime ?? ''}`;

function toColumns({ time, recurrence, ...fields }: EventFields) {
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
function toEvent(row: EventRow): EventFields & { id: string } {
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
