import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, getTableColumns, gte, lte } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { alias } from 'drizzle-orm/pg-core';
import { accounts, categories, transactions } from '../db/schema.js';
import type { ExportRange } from './export.schemas.js';
import { exportedTables, FILE_VERSION } from './exported-tables.js';
import { toTransactionsCsv } from './transactions-csv.js';

const toAccounts = alias(accounts, 'to_accounts');

@Injectable()
export class ExportService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  /** Read in one snapshot, so that no row refers to one that is missing. */
  allData(ownerId: string) {
    return this.db.transaction(
      async (tx) => {
        const data: Record<string, unknown[]> = {};
        for (const [name, table] of Object.entries(exportedTables)) {
          const { ownerId: owner, ...columns } = getTableColumns(table);
          data[name] = await tx
            .select(columns)
            .from(table)
            .where(eq(owner, ownerId))
            .orderBy(asc(columns.createdAt), asc(columns.id));
        }
        return { version: FILE_VERSION, exportedAt: new Date(), ...data };
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    );
  }

  async transactionsCsv(
    ownerId: string,
    { from, to }: ExportRange,
  ): Promise<string> {
    const rows = await this.db
      .select({
        occurredOn: transactions.occurredOn,
        type: transactions.type,
        amount: transactions.amount,
        currency: accounts.currency,
        account: accounts.name,
        toAccount: toAccounts.name,
        toAmount: transactions.toAmount,
        toCurrency: toAccounts.currency,
        category: categories.name,
        description: transactions.description,
      })
      .from(transactions)
      .innerJoin(accounts, eq(accounts.id, transactions.accountId))
      .leftJoin(toAccounts, eq(toAccounts.id, transactions.toAccountId))
      .leftJoin(categories, eq(categories.id, transactions.categoryId))
      .where(
        and(
          eq(transactions.ownerId, ownerId),
          from ? gte(transactions.occurredOn, from) : undefined,
          to ? lte(transactions.occurredOn, to) : undefined,
        ),
      )
      .orderBy(
        asc(transactions.occurredOn),
        asc(transactions.createdAt),
        asc(transactions.id),
      );
    return toTransactionsCsv(rows);
  }
}
