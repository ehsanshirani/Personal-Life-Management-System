import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, gte, lte, ne, or, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { addDays } from '../calendar/dates.js';
import {
  accounts,
  categories,
  plannedTransactions,
  transactions,
} from '../db/schema.js';
import { conflictOnReference } from '../shared/database-errors.js';
import type {
  CreateTransaction,
  ListTransactions,
  SummaryRange,
  TransactionInput,
} from './finance.schemas.js';
import { resolveMoney } from './resolve-money.js';
import { summarize, type SummaryRow } from './summary.js';

export const transactionColumns = {
  id: transactions.id,
  type: transactions.type,
  accountId: transactions.accountId,
  amount: transactions.amount,
  toAccountId: transactions.toAccountId,
  toAmount: transactions.toAmount,
  categoryId: transactions.categoryId,
  occurredOn: transactions.occurredOn,
  description: transactions.description,
};

export const REFERENCE_REMOVED = 'The account or category was just deleted';

@Injectable()
export class TransactionsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findAll(ownerId: string, query: ListTransactions) {
    const where = and(
      eq(transactions.ownerId, ownerId),
      query.from ? gte(transactions.occurredOn, query.from) : undefined,
      query.to ? lte(transactions.occurredOn, query.to) : undefined,
      query.type ? eq(transactions.type, query.type) : undefined,
      query.categoryId
        ? eq(transactions.categoryId, query.categoryId)
        : undefined,
      query.accountId
        ? or(
            eq(transactions.accountId, query.accountId),
            eq(transactions.toAccountId, query.accountId),
          )
        : undefined,
    );

    const [items, total] = await Promise.all([
      this.db
        .select(transactionColumns)
        .from(transactions)
        .where(where)
        .orderBy(
          desc(transactions.occurredOn),
          desc(transactions.createdAt),
          desc(transactions.id),
        )
        .limit(query.limit)
        .offset(query.offset),
      this.db.$count(transactions, where),
    ]);
    return { items, total };
  }

  async findOne(ownerId: string, id: string) {
    const [transaction] = await this.db
      .select(transactionColumns)
      .from(transactions)
      .where(this.ownedBy(ownerId, id));
    if (!transaction) throw new NotFoundException('Transaction not found');
    return transaction;
  }

  async create(ownerId: string, { id, ...input }: CreateTransaction) {
    const values = await this.toValues(ownerId, input);
    const [created] = await conflictOnReference(
      this.db
        .insert(transactions)
        .values({ ...values, id, ownerId })
        .onConflictDoNothing({ target: transactions.id })
        .returning(transactionColumns),
      REFERENCE_REMOVED,
    );
    if (created) return created;

    // The id was used before: a retry of the same request returns the stored row.
    const [existing] = await this.db
      .select(transactionColumns)
      .from(transactions)
      .where(this.ownedBy(ownerId, id!));
    const isRetry =
      existing !== undefined &&
      Object.entries(values).every(
        ([key, value]) => existing[key as keyof typeof values] === value,
      );
    if (!isRetry) {
      throw new ConflictException('A different transaction has this id');
    }
    return existing;
  }

  async update(ownerId: string, id: string, input: TransactionInput) {
    const values = await this.toValues(ownerId, input);
    const [updated] = await conflictOnReference(
      this.db
        .update(transactions)
        .set(values)
        .where(this.ownedBy(ownerId, id))
        .returning(transactionColumns),
      REFERENCE_REMOVED,
    );
    if (!updated) throw new NotFoundException('Transaction not found');
    return updated;
  }

  remove(ownerId: string, id: string): Promise<void> {
    return this.db.transaction(async (tx) => {
      const [removed] = await tx
        .delete(transactions)
        .where(this.ownedBy(ownerId, id))
        .returning({
          plannedId: transactions.plannedId,
          dueOn: transactions.plannedDueOn,
        });
      if (!removed) throw new NotFoundException('Transaction not found');

      const { plannedId, dueOn } = removed;
      if (!plannedId || !dueOn) return;
      // Undoes the latest payment: its due date is open again. An older one
      // stays settled, because the dates after it already are.
      await tx
        .update(plannedTransactions)
        .set({ settledThrough: addDays(dueOn, -1) })
        .where(
          and(
            eq(plannedTransactions.id, plannedId),
            eq(plannedTransactions.settledThrough, dueOn),
          ),
        );
    });
  }

  /** Transfers are left out: moving money between own accounts is neither income nor expense. */
  async summary(ownerId: string, { from, to }: SummaryRange) {
    const rows = await this.db
      .select({
        currency: accounts.currency,
        type: transactions.type,
        categoryId: transactions.categoryId,
        categoryName: categories.name,
        total: sql<string>`sum(${transactions.amount})`,
      })
      .from(transactions)
      .innerJoin(accounts, eq(accounts.id, transactions.accountId))
      .leftJoin(categories, eq(categories.id, transactions.categoryId))
      .where(
        and(
          eq(transactions.ownerId, ownerId),
          ne(transactions.type, 'transfer'),
          gte(transactions.occurredOn, from),
          lte(transactions.occurredOn, to),
        ),
      )
      .groupBy(
        accounts.currency,
        transactions.type,
        transactions.categoryId,
        categories.name,
      );
    return { from, to, currencies: summarize(rows as SummaryRow[]) };
  }

  private ownedBy(ownerId: string, id: string) {
    return and(eq(transactions.ownerId, ownerId), eq(transactions.id, id));
  }

  private async toValues(ownerId: string, input: TransactionInput) {
    return {
      ...(await resolveMoney(this.db, ownerId, input)),
      occurredOn: input.occurredOn,
      description: input.description,
    };
  }
}
