import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gte, lte, ne, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { monthsUntil } from '../calendar/dates.js';
import { accounts, categories, transactions } from '../db/schema.js';
import type { MonthlyReport } from './reports.schemas.js';
import { summarize, type SummaryRow } from './summary.js';

@Injectable()
export class ReportsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  /** The same totals as the summary of each month, read with one query. */
  async monthly(
    ownerId: string,
    { until, months: count, calendar }: MonthlyReport,
  ) {
    const months = monthsUntil(until, count, calendar);
    const starts = sql.param(months.map(({ from }) => from));
    // PostgreSQL does not know Jalali months, so it gets their first days.
    const month =
      sql<number>`width_bucket(${transactions.occurredOn}, ${starts}::date[])`.as(
        'month',
      );
    const rows = await this.db
      .select({
        month,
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
          gte(transactions.occurredOn, months[0].from),
          lte(transactions.occurredOn, months[count - 1].to),
        ),
      )
      .groupBy(
        month,
        accounts.currency,
        transactions.type,
        transactions.categoryId,
        categories.name,
      );

    return months.map((range, index) => ({
      ...range,
      // Buckets count from 1.
      currencies: summarize(
        rows.filter((row) => row.month === index + 1) as SummaryRow[],
      ),
    }));
  }
}
