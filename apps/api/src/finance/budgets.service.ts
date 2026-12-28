import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  desc,
  eq,
  gt,
  isNotNull,
  isNull,
  lt,
  lte,
  or,
  sql,
} from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { alias } from 'drizzle-orm/pg-core';
import { budgets, categories } from '../db/schema.js';
import { conflictOnReference } from '../shared/database-errors.js';
import type { SetBudget } from './budgets.schemas.js';
import type { SummaryRange } from './finance.schemas.js';
import { TransactionsService } from './transactions.service.js';

@Injectable()
export class BudgetsService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    private readonly transactions: TransactionsService,
  ) {}

  /** The budget of all categories comes first, then the others by name. */
  async findAll(ownerId: string, range: SummaryRange) {
    const limits = this.db
      .select({
        categoryId: budgets.categoryId,
        currency: budgets.currency,
        startsOn: budgets.startsOn,
        amount: budgets.amount,
        nextStartsOn: sql<
          string | null
        >`lead(${budgets.startsOn}) over (partition by ${budgets.categoryId}, ${budgets.currency} order by ${budgets.startsOn})`.as(
          'next_starts_on',
        ),
      })
      .from(budgets)
      .where(eq(budgets.ownerId, ownerId))
      .as('limits');

    const [rows, summary] = await Promise.all([
      this.db
        .select({
          categoryId: limits.categoryId,
          currency: limits.currency,
          startsOn: limits.startsOn,
          nextStartsOn: limits.nextStartsOn,
          amount: limits.amount,
        })
        .from(limits)
        .leftJoin(categories, eq(categories.id, limits.categoryId))
        .where(
          and(
            lte(limits.startsOn, range.from),
            or(
              isNull(limits.nextStartsOn),
              gt(limits.nextStartsOn, range.from),
            ),
            isNotNull(limits.amount),
          ),
        )
        .orderBy(sql`${categories.name} asc nulls first`, asc(limits.currency)),
      this.transactions.summary(ownerId, range),
    ]);

    return rows.map((row) => {
      const spending = summary.currencies.find(
        ({ currency }) => currency === row.currency,
      );
      const spent =
        row.categoryId === null
          ? spending?.expense
          : spending?.categories.find(({ id }) => id === row.categoryId)?.total;
      return { ...row, spent: spent ?? 0 };
    });
  }

  async set(ownerId: string, input: SetBudget): Promise<void> {
    if (input.categoryId !== null) {
      await this.checkCategory(ownerId, input.categoryId);
    }
    await conflictOnReference(
      this.db.transaction(async (tx) => {
        await tx
          .insert(budgets)
          .values({ ...input, ownerId })
          .onConflictDoUpdate({
            target: [
              budgets.ownerId,
              budgets.categoryId,
              budgets.currency,
              budgets.startsOn,
            ],
            set: { amount: input.amount, updatedAt: new Date() },
          });

        // An end without a budget before it means nothing, but it would cut
        // off a budget that is added later for an earlier month.
        const earlier = alias(budgets, 'earlier');
        const amountBefore = tx
          .select({ amount: earlier.amount })
          .from(earlier)
          .where(
            and(
              eq(earlier.ownerId, budgets.ownerId),
              sql`${earlier.categoryId} is not distinct from ${budgets.categoryId}`,
              eq(earlier.currency, budgets.currency),
              lt(earlier.startsOn, budgets.startsOn),
            ),
          )
          .orderBy(desc(earlier.startsOn))
          .limit(1);
        await tx
          .delete(budgets)
          .where(
            and(
              eq(budgets.ownerId, ownerId),
              input.categoryId === null
                ? isNull(budgets.categoryId)
                : eq(budgets.categoryId, input.categoryId),
              eq(budgets.currency, input.currency),
              isNull(budgets.amount),
              sql`${amountBefore} is null`,
            ),
          );
      }),
      'The category was just deleted',
    );
  }

  private async checkCategory(ownerId: string, id: string) {
    const [category] = await this.db
      .select({ kind: categories.kind })
      .from(categories)
      .where(and(eq(categories.ownerId, ownerId), eq(categories.id, id)));
    if (category?.kind !== 'expense') {
      throw new BadRequestException('A budget needs an expense category');
    }
  }
}
