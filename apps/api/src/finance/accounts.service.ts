import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, isNotNull, ne, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { accounts, transactions } from '../db/schema.js';
import { conflictOnReference } from '../shared/database-errors.js';
import type {
  CreateAccount,
  FirstTransfer,
  UpdateAccount,
} from './finance.schemas.js';
import { toSafeAmount } from './money.js';
import { resolveMoney } from './resolve-money.js';
import { REFERENCE_REMOVED } from './transactions.service.js';

type Database = Pick<NodePgDatabase, 'select' | 'insert'>;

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

  /** A debt and its first transfer are stored together or not at all. */
  async create(ownerId: string, { transfer, ...input }: CreateAccount) {
    const id = await this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(accounts)
        .values({ ...input, ownerId })
        // Two keys have the id, and requests at the same time can meet either.
        .onConflictDoNothing()
        .returning({ id: accounts.id });
      if (!created) {
        // The id was used before: a retry of the same request returns the stored account.
        await this.checkRetry(tx, ownerId, input, transfer);
        return input.id!;
      }
      if (transfer) {
        const values = await firstTransaction(
          tx,
          ownerId,
          created.id,
          transfer,
        );
        await conflictOnReference(
          tx.insert(transactions).values({ ...values, ownerId }),
          REFERENCE_REMOVED,
        );
      }
      return created.id;
    });
    return this.findOne(ownerId, id);
  }

  async update(ownerId: string, id: string, input: UpdateAccount) {
    const [updated] = await this.db
      .update(accounts)
      .set(input)
      .where(
        and(
          eq(accounts.ownerId, ownerId),
          eq(accounts.id, id),
          input.type &&
            (input.type === 'debt'
              ? eq(accounts.type, 'debt')
              : ne(accounts.type, 'debt')),
        ),
      )
      .returning({ id: accounts.id });
    const account = await this.findOne(ownerId, id);
    if (!updated) {
      throw new BadRequestException(
        'An account cannot change between a debt and a normal type',
      );
    }
    return account;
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

  private async checkRetry(
    db: Database,
    ownerId: string,
    input: Omit<CreateAccount, 'transfer'>,
    transfer?: FirstTransfer,
  ): Promise<void> {
    const id = input.id!;
    const [existing] = await db
      .select()
      .from(accounts)
      .where(and(eq(accounts.ownerId, ownerId), eq(accounts.id, id)));
    let isRetry = existing !== undefined && hasValues(existing, input);
    if (isRetry && transfer) {
      const values = await firstTransaction(db, ownerId, id, transfer);
      const recorded = await db
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.ownerId, ownerId),
            eq(transactions.accountId, values.accountId),
            eq(transactions.occurredOn, values.occurredOn),
          ),
        );
      isRetry = recorded.some((row) => hasValues(row, values));
    }
    if (!isRetry) {
      throw new ConflictException('A different account has this id');
    }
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

/** Lending moves money into the debt, borrowing moves it out. */
async function firstTransaction(
  db: Database,
  ownerId: string,
  debtId: string,
  { direction, accountId, amount, toAmount, occurredOn }: FirstTransfer,
) {
  const sides =
    direction === 'lent'
      ? { accountId, toAccountId: debtId }
      : { accountId: debtId, toAccountId: accountId };
  const money = await resolveMoney(db, ownerId, {
    type: 'transfer',
    ...sides,
    amount,
    toAmount,
  });
  return { ...money, occurredOn };
}

const hasValues = <Row extends object>(row: Row, values: Partial<Row>) =>
  Object.entries(values).every(
    ([key, value]) => row[key as keyof Row] === value,
  );
