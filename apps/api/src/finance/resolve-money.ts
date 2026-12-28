import { BadRequestException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { accounts, categories } from '../db/schema.js';
import type { MoneyInput } from './finance.schemas.js';
import { resolveToAmount } from './transfer.js';

type Reader = Pick<NodePgDatabase, 'select'>;

/** Checks the references and fills every column, so an update leaves nothing stale. */
export async function resolveMoney(
  db: Reader,
  ownerId: string,
  input: MoneyInput,
) {
  const common = {
    type: input.type,
    accountId: input.accountId,
    amount: input.amount,
  };
  const fromCurrency = await accountCurrency(db, ownerId, input.accountId);

  if (input.type === 'transfer') {
    if (input.accountId === input.toAccountId) {
      throw new BadRequestException('A transfer needs two different accounts');
    }
    const toCurrency = await accountCurrency(db, ownerId, input.toAccountId);
    return {
      ...common,
      toAccountId: input.toAccountId,
      toAmount: resolveToAmount(input, fromCurrency, toCurrency),
      categoryId: null,
    };
  }

  if (input.categoryId !== null) {
    const [category] = await db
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

async function accountCurrency(db: Reader, ownerId: string, id: string) {
  const [account] = await db
    .select({ currency: accounts.currency })
    .from(accounts)
    .where(and(eq(accounts.ownerId, ownerId), eq(accounts.id, id)));
  if (!account) throw new BadRequestException(`Account ${id} not found`);
  return account.currency;
}
