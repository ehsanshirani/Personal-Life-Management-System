import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, gte, lte, ne, or, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { accounts, categories, transactions } from '../db/schema.js';
import { conflictOnReference } from '../shared/database-errors.js';
import type {
  CreateTransaction,
  ListTransactions,
  SummaryRange,
  TransactionInput,
} from './finance.schemas.js';
import { summarize, type SummaryRow } from './summary.js';
import { resolveToAmount } from './transfer.js';

const publicColumns = {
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

const REFERENCE_REMOVED = 'The account or category was just deleted';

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
        .select(publicColumns)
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
      .select(publicColumns)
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
        .returning(publicColumns),
      REFERENCE_REMOVED,
    );
    if (created) return created;

    // The id was used before: a retry of the same request returns the stored row.
    const [existing] = await this.db
      .select(publicColumns)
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
        .returning(publicColumns),
      REFERENCE_REMOVED,
    );
    if (!updated) throw new NotFoundException('Transaction not found');
    return updated;
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const removed = await this.db
      .delete(transactions)
      .where(this.ownedBy(ownerId, id))
      .returning({ id: transactions.id });
    if (removed.length === 0) {
      throw new NotFoundException('Transaction not found');
    }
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

  /** Checks the references and fills every column, so an update leaves nothing stale. */
  private async toValues(ownerId: string, input: TransactionInput) {
    const common = {
      type: input.type,
      accountId: input.accountId,
      amount: input.amount,
      occurredOn: input.occurredOn,
      description: input.description,
    };
    const fromCurrency = await this.accountCurrency(ownerId, input.accountId);

    if (input.type === 'transfer') {
      if (input.accountId === input.toAccountId) {
        throw new BadRequestException(
          'A transfer needs two different accounts',
        );
      }
      const toCurrency = await this.accountCurrency(ownerId, input.toAccountId);
      return {
        ...common,
        toAccountId: input.toAccountId,
        toAmount: resolveToAmount(input, fromCurrency, toCurrency),
        categoryId: null,
      };
    }

    if (input.categoryId !== null) {
      const [category] = await this.db
        .select({ kind: categories.kind })
        .from(categories)
        .where(
          and(
            eq(categories.ownerId, ownerId),
            eq(categories.id, input.categoryId),
          ),
        );
      if (!category) throw new BadRequestException('Category not found');
      if (category.kind !== input.type) {
        throw new BadRequestException(
          `An ${input.type} needs an ${input.type} category`,
        );
      }
    }
    return {
      ...common,
      toAccountId: null,
      toAmount: null,
      categoryId: input.categoryId,
    };
  }

  private async accountCurrency(ownerId: string, id: string) {
    const [account] = await this.db
      .select({ currency: accounts.currency })
      .from(accounts)
      .where(and(eq(accounts.ownerId, ownerId), eq(accounts.id, id)));
    if (!account) throw new BadRequestException(`Account ${id} not found`);
    return account.currency;
  }
}
