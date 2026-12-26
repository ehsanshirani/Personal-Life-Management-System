import { z } from 'zod';
import {
  accountType,
  categoryKind,
  currency,
  transactionType,
} from '../db/schema.js';

/** Keeps sums of many transactions inside JavaScript's safe integer range. */
export const MAX_AMOUNT = 10_000_000_000_000;

const hasChanges = (input: object) => Object.keys(input).length > 0;
const NO_CHANGES = 'must change at least one field';

const name = z.string().trim().min(1).max(100);
const amount = z.int().min(1).max(MAX_AMOUNT);
const balance = z.int().min(-MAX_AMOUNT).max(MAX_AMOUNT);

export const createAccountSchema = z.strictObject({
  name,
  type: z.enum(accountType.enumValues),
  currency: z.enum(currency.enumValues),
  openingBalance: balance.default(0),
});
export type CreateAccount = z.infer<typeof createAccountSchema>;

/** The currency is fixed, because it gives existing amounts their meaning. */
export const updateAccountSchema = z
  .strictObject({
    name,
    type: z.enum(accountType.enumValues),
    openingBalance: balance,
    archived: z.boolean(),
  })
  .partial()
  .refine(hasChanges, NO_CHANGES);
export type UpdateAccount = z.infer<typeof updateAccountSchema>;

export const createCategorySchema = z.strictObject({
  name,
  kind: z.enum(categoryKind.enumValues),
});
export type CreateCategory = z.infer<typeof createCategorySchema>;

/** The kind is fixed, because existing transactions depend on it. */
export const updateCategorySchema = z
  .strictObject({ name, archived: z.boolean() })
  .partial()
  .refine(hasChanges, NO_CHANGES);
export type UpdateCategory = z.infer<typeof updateCategorySchema>;

const commonFields = {
  accountId: z.uuid(),
  amount,
  occurredOn: z.iso.date(),
  description: z.string().trim().max(1000).default(''),
};
const entryFields = {
  ...commonFields,
  categoryId: z.uuid().nullable().default(null),
};
const transferFields = {
  ...commonFields,
  toAccountId: z.uuid(),
  toAmount: amount.optional(),
};

export const updateTransactionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('income'), ...entryFields }),
  z.strictObject({ type: z.literal('expense'), ...entryFields }),
  z.strictObject({ type: z.literal('transfer'), ...transferFields }),
]);
export type TransactionInput = z.infer<typeof updateTransactionSchema>;

/** Clients may choose the id, so that retrying a request cannot record it twice. */
const clientId = { id: z.uuid().optional() };

export const createTransactionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('income'), ...clientId, ...entryFields }),
  z.strictObject({ type: z.literal('expense'), ...clientId, ...entryFields }),
  z.strictObject({
    type: z.literal('transfer'),
    ...clientId,
    ...transferFields,
  }),
]);
export type CreateTransaction = z.infer<typeof createTransactionSchema>;

const orderedRange = (range: { from?: string; to?: string }) =>
  !range.from || !range.to || range.from <= range.to;
const orderedRangeError = { path: ['to'], error: 'must not be before "from"' };

export const listTransactionsSchema = z
  .strictObject({
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    type: z.enum(transactionType.enumValues).optional(),
    accountId: z.uuid().optional(),
    categoryId: z.uuid().optional(),
    limit: z.coerce.number().int().min(1).max(200).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine(orderedRange, orderedRangeError);
export type ListTransactions = z.infer<typeof listTransactionsSchema>;

export const summaryRangeSchema = z
  .strictObject({ from: z.iso.date(), to: z.iso.date() })
  .refine(orderedRange, orderedRangeError);
export type SummaryRange = z.infer<typeof summaryRangeSchema>;
