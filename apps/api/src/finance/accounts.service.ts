import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, isNotNull, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { accounts, transactions } from '../db/schema.js';
import { conflictOnReference } from '../shared/database-errors.js';
import type { CreateAccount, UpdateAccount } from './finance.schemas.js';
import { toSafeAmount } from './money.js';

@Injectable()
export class AccountsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  findAll(ownerId: string) {
    return this.findWithBalance(ownerId);
  }

  async findOne(ownerId: string, id: string) {
    const [account] = await this.findWithBalance(ownerId, id);
    if (!account) throw new NotFoundException('Account not found');
    return account;
  }

  async create(ownerId: string, input: CreateAccount) {
    const [{ id }] = await this.db
      .insert(accounts)
      .values({ ...input, ownerId })
      .returning({ id: accounts.id });
    return this.findOne(ownerId, id);
  }

  async update(ownerId: string, id: string, input: UpdateAccount) {
    await this.db
      .update(accounts)
      .set(input)
      .where(and(eq(accounts.ownerId, ownerId), eq(accounts.id, id)));
    return this.findOne(ownerId, id);
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const removed = await conflictOnReference(
      this.db
        .delete(accounts)
        .where(and(eq(accounts.ownerId, ownerId), eq(accounts.id, id)))
        .returning({ id: accounts.id }),
      'The account has recorded or planned transactions. Archive it instead.',
    );
    if (removed.length === 0) throw new NotFoundException('Account not found');
  }

  /** Balances are always derived from transactions, never stored. */
  private async findWithBalance(ownerId: string, id?: string) {
    const ownSide = this.db
      .select({
        accountId: transactions.accountId,
        total:
          sql<string>`sum(case when ${transactions.type} = 'income' then ${transactions.amount} else -${transactions.amount} end)`.as(
            'own_total',
          ),
      })
      .from(transactions)
      .where(eq(transactions.ownerId, ownerId))
      .groupBy(transactions.accountId)
      .as('own_side');
    const receivedSide = this.db
      .select({
        accountId: transactions.toAccountId,
        total: sql<string>`sum(${transactions.toAmount})`.as('received_total'),
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.ownerId, ownerId),
          isNotNull(transactions.toAccountId),
        ),
      )
      .groupBy(transactions.toAccountId)
      .as('received_side');

    const rows = await this.db
      .select({
        id: accounts.id,
        name: accounts.name,
        type: accounts.type,
        currency: accounts.currency,
        openingBalance: accounts.openingBalance,
        archived: accounts.archived,
        balance: sql<string>`${accounts.openingBalance} + coalesce(${ownSide.total}, 0) + coalesce(${receivedSide.total}, 0)`,
      })
      .from(accounts)
      .leftJoin(ownSide, eq(ownSide.accountId, accounts.id))
      .leftJoin(receivedSide, eq(receivedSide.accountId, accounts.id))
      .where(
        and(
          eq(accounts.ownerId, ownerId),
          id === undefined ? undefined : eq(accounts.id, id),
        ),
      )
      .orderBy(asc(accounts.createdAt), asc(accounts.id));

    return rows.map((row) => ({ ...row, balance: toSafeAmount(row.balance) }));
  }
}
