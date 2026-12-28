import { isDeepStrictEqual } from 'node:util';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, getTableColumns, lte } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { addDays } from '../calendar/dates.js';
import {
  datesBetween,
  nextDate,
  recurrenceFromRow,
  recurrenceToColumns,
} from '../calendar/recurrence.js';
import { plannedTransactions, transactions } from '../db/schema.js';
import { minutesOfPlanned, saveReminders } from '../reminders/reminder-rows.js';
import {
  conflictOnDuplicate,
  conflictOnReference,
} from '../shared/database-errors.js';
import type {
  CreatePlanned,
  ListDue,
  MoneyInput,
  PlannedInput,
  RecordPlanned,
} from './finance.schemas.js';
import { resolveMoney } from './resolve-money.js';
import {
  REFERENCE_REMOVED,
  transactionColumns,
} from './transactions.service.js';

type Database = Pick<NodePgDatabase, 'select' | 'update'>;
type PlannedRow = typeof plannedTransactions.$inferSelect;

const columns = {
  ...getTableColumns(plannedTransactions),
  reminders: minutesOfPlanned,
};

@Injectable()
export class PlannedService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  /** By the next due date. Those that are over come last. */
  async findAll(ownerId: string) {
    const rows = await this.db
      .select(columns)
      .from(plannedTransactions)
      .where(eq(plannedTransactions.ownerId, ownerId));
    return rows.map(toPlanned).sort((a, b) => {
      const [first, second] = [sortKey(a), sortKey(b)];
      return first < second ? -1 : first > second ? 1 : 0;
    });
  }

  /** By date. The dates are computed here, because only the rule is stored. */
  async findDue(ownerId: string, { from, to }: ListDue) {
    const rows = await this.db
      .select()
      .from(plannedTransactions)
      .where(
        and(
          eq(plannedTransactions.ownerId, ownerId),
          lte(plannedTransactions.startOn, to),
        ),
      )
      .orderBy(plannedTransactions.title, plannedTransactions.id);
    return rows
      .flatMap((row) =>
        openDates(row, from, to).map((dueOn) => ({ plannedId: row.id, dueOn })),
      )
      .sort((a, b) => (a.dueOn < b.dueOn ? -1 : a.dueOn > b.dueOn ? 1 : 0));
  }

  async findOne(ownerId: string, id: string) {
    const planned = await this.read(this.db, ownerId, id);
    if (!planned) throw new NotFoundException('Planned transaction not found');
    return planned;
  }

  create(ownerId: string, { id, ...input }: CreatePlanned) {
    return this.db.transaction(async (tx) => {
      const values = await toValues(tx, ownerId, input);
      const [created] = await conflictOnReference(
        tx
          .insert(plannedTransactions)
          .values({ ...values, id, ownerId })
          .onConflictDoNothing({ target: plannedTransactions.id })
          .returning({ id: plannedTransactions.id }),
        REFERENCE_REMOVED,
      );
      if (created) {
        const source = { ownerId, plannedId: created.id };
        await saveReminders(tx, source, input.reminders);
        return (await this.read(tx, ownerId, created.id))!;
      }

      // The id was used before: a retry of the same request returns the stored one.
      const existing = await this.read(tx, ownerId, id!);
      const { frequency, interval, calendar, until, ...plain } = values;
      const sent = {
        ...plain,
        recurrence: recurrenceFromRow({ frequency, interval, calendar, until }),
        reminders: input.reminders,
      };
      const isRetry =
        existing !== undefined &&
        Object.entries(sent).every(([key, value]) =>
          isDeepStrictEqual(existing[key as keyof typeof sent], value),
        );
      if (!isRetry) {
        throw new ConflictException(
          'A different planned transaction has this id',
        );
      }
      return existing;
    });
  }

  replace(ownerId: string, id: string, input: PlannedInput) {
    return this.db.transaction(async (tx) => {
      const current = await this.lock(tx, ownerId, id);
      const values = await toValues(tx, ownerId, input);
      await conflictOnReference(
        tx
          .update(plannedTransactions)
          .set({
            ...values,
            // Another first date starts the plan again from there.
            settledThrough:
              values.startOn === current.startOn
                ? current.settledThrough
                : null,
          })
          .where(this.ownedBy(ownerId, id)),
        REFERENCE_REMOVED,
      );
      await saveReminders(tx, { ownerId, plannedId: id }, input.reminders);
      return (await this.read(tx, ownerId, id))!;
    });
  }

  record(ownerId: string, id: string, input: RecordPlanned) {
    return this.db.transaction(async (tx) => {
      const planned = await this.lock(tx, ownerId, id);
      const values = {
        ...(await resolveMoney(tx, ownerId, {
          ...planned,
          amount: input.amount,
          toAmount: input.toAmount,
        } as MoneyInput)),
        occurredOn: input.occurredOn,
        description: planned.title,
        plannedId: id,
        plannedDueOn: input.dueOn,
      };

      if (input.id) {
        const [existing] = await tx
          .select()
          .from(transactions)
          .where(
            and(
              eq(transactions.ownerId, ownerId),
              eq(transactions.id, input.id),
            ),
          );
        const isRetry =
          existing !== undefined &&
          Object.entries(values).every(
            ([key, value]) => existing[key as keyof typeof values] === value,
          );
        if (isRetry) return pickPublic(existing);
      }

      await this.settle(tx, planned, input.dueOn);
      const [created] = await conflictOnDuplicate(
        tx
          .insert(transactions)
          .values({ ...values, id: input.id, ownerId })
          .returning(transactionColumns),
        'A different transaction has this id',
      );
      return created;
    });
  }

  skip(ownerId: string, id: string, dueOn: string): Promise<void> {
    return this.db.transaction(async (tx) =>
      this.settle(tx, await this.lock(tx, ownerId, id), dueOn),
    );
  }

  /** Recorded transactions stay, because the money has moved. */
  async remove(ownerId: string, id: string): Promise<void> {
    const removed = await this.db
      .delete(plannedTransactions)
      .where(this.ownedBy(ownerId, id))
      .returning({ id: plannedTransactions.id });
    if (removed.length === 0) {
      throw new NotFoundException('Planned transaction not found');
    }
  }

  /** Due dates are settled one after another, so one date is enough to store. */
  private async settle(db: Database, planned: PlannedRow, dueOn: string) {
    if (nextOf(planned) !== dueOn) {
      throw new ConflictException('This is not the next due date');
    }
    await db
      .update(plannedTransactions)
      .set({ settledThrough: dueOn })
      .where(eq(plannedTransactions.id, planned.id));
  }

  /** Two requests at the same time must not settle the same due date. */
  private async lock(db: Database, ownerId: string, id: string) {
    const [row] = await db
      .select()
      .from(plannedTransactions)
      .where(this.ownedBy(ownerId, id))
      .for('update');
    if (!row) throw new NotFoundException('Planned transaction not found');
    return row;
  }

  private async read(db: Database, ownerId: string, id: string) {
    const [row] = await db
      .select(columns)
      .from(plannedTransactions)
      .where(this.ownedBy(ownerId, id));
    return row && toPlanned(row);
  }

  private ownedBy(ownerId: string, id: string) {
    return and(
      eq(plannedTransactions.ownerId, ownerId),
      eq(plannedTransactions.id, id),
    );
  }
}

async function toValues(db: Database, ownerId: string, input: PlannedInput) {
  return {
    ...(await resolveMoney(db, ownerId, input)),
    title: input.title,
    startOn: input.startOn,
    ...recurrenceToColumns(input.recurrence),
  };
}

const ruleOf = (row: PlannedRow) => ({
  startOn: row.startOn,
  recurrence: recurrenceFromRow(row),
});

const nextOf = (row: PlannedRow) => nextDate(ruleOf(row), row.settledThrough);

function openDates(row: PlannedRow, from: string, to: string) {
  const { settledThrough } = row;
  const isSettled = settledThrough !== null && settledThrough >= from;
  return datesBetween(
    ruleOf(row),
    isSettled ? addDays(settledThrough, 1) : from,
    to,
  );
}

const toPlanned = (row: PlannedRow & { reminders: number[] }) => ({
  id: row.id,
  title: row.title,
  type: row.type,
  accountId: row.accountId,
  amount: row.amount,
  toAccountId: row.toAccountId,
  toAmount: row.toAmount,
  categoryId: row.categoryId,
  startOn: row.startOn,
  recurrence: recurrenceFromRow(row),
  /** The first due date that is neither recorded nor skipped. Null when over. */
  nextOn: nextOf(row),
  reminders: row.reminders,
});

const sortKey = (planned: ReturnType<typeof toPlanned>) =>
  `${planned.nextOn ?? '9999'} ${planned.title} ${planned.id}`;

const pickPublic = (row: typeof transactions.$inferSelect) =>
  Object.fromEntries(
    Object.keys(transactionColumns).map((key) => [
      key,
      row[key as keyof typeof transactionColumns],
    ]),
  );
