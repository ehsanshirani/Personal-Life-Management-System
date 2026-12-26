import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

const createdAt = timestamp('created_at', { withTimezone: true })
  .notNull()
  .defaultNow();
const updatedAt = timestamp('updated_at', { withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

/** Owner of all personal data. Sign-in fields wait for the authentication decision. */
export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  createdAt,
});

const ownerId = uuid('owner_id')
  .notNull()
  .references(() => users.id);

export const currency = pgEnum('currency', ['IRR', 'USD', 'EUR']);
export const accountType = pgEnum('account_type', ['bank', 'cash', 'wallet']);
export const categoryKind = pgEnum('category_kind', ['income', 'expense']);
export const transactionType = pgEnum('transaction_type', [
  'income',
  'expense',
  'transfer',
]);

/** Money is an integer in the currency's smallest stored unit: rial for IRR, cent for USD and EUR. */
export const accounts = pgTable(
  'accounts',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    name: text().notNull(),
    type: accountType().notNull(),
    currency: currency().notNull(),
    openingBalance: bigint('opening_balance', { mode: 'number' })
      .notNull()
      .default(0),
    archived: boolean().notNull().default(false),
    createdAt,
    updatedAt,
  },
  (table) => [unique().on(table.ownerId, table.id)],
);

export const categories = pgTable(
  'categories',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    name: text().notNull(),
    kind: categoryKind().notNull(),
    archived: boolean().notNull().default(false),
    createdAt,
    updatedAt,
  },
  (table) => [
    unique().on(table.ownerId, table.id),
    unique().on(table.ownerId, table.kind, table.name),
  ],
);

/** A transfer is one row with two account sides, so it can never be half recorded. */
export const transactions = pgTable(
  'transactions',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId,
    type: transactionType().notNull(),
    accountId: uuid('account_id').notNull(),
    amount: bigint({ mode: 'number' }).notNull(),
    toAccountId: uuid('to_account_id'),
    toAmount: bigint('to_amount', { mode: 'number' }),
    categoryId: uuid('category_id'),
    occurredOn: date('occurred_on', { mode: 'string' }).notNull(),
    description: text().notNull().default(''),
    createdAt,
    updatedAt,
  },
  (table) => [
    foreignKey({
      name: 'transactions_account_fk',
      columns: [table.ownerId, table.accountId],
      foreignColumns: [accounts.ownerId, accounts.id],
    }),
    foreignKey({
      name: 'transactions_to_account_fk',
      columns: [table.ownerId, table.toAccountId],
      foreignColumns: [accounts.ownerId, accounts.id],
    }),
    foreignKey({
      name: 'transactions_category_fk',
      columns: [table.ownerId, table.categoryId],
      foreignColumns: [categories.ownerId, categories.id],
    }),
    check(
      'transactions_amounts_positive',
      sql`${table.amount} > 0 and (${table.toAmount} is null or ${table.toAmount} > 0)`,
    ),
    check(
      'transactions_transfer_shape',
      sql`case when ${table.type} = 'transfer'
        then ${table.toAccountId} is not null
          and ${table.toAmount} is not null
          and ${table.toAccountId} <> ${table.accountId}
          and ${table.categoryId} is null
        else ${table.toAccountId} is null and ${table.toAmount} is null
      end`,
    ),
    index().on(table.ownerId, table.occurredOn),
    index().on(table.accountId),
    index().on(table.toAccountId),
    index().on(table.categoryId),
  ],
);
