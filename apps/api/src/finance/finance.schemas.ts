import { z } from 'zod';
import {
  accountType,
  categoryKind,
  currency,
  transactionType,
} from '../db/schema.js';
import { daysBetween } from '../calendar/dates.js';
import {
  calendarDate,
  recurrenceSchema,
} from '../calendar/recurrence.schema.js';
import { reminderMinutes } from '../reminders/reminder-rows.js';
import { clientId, hasChanges, NO_CHANGES } from '../shared/validation.js';

/** Keeps sums of many transactions inside JavaScript's safe integer range. */
export const MAX_AMOUNT = 10_000_000_000_000;

const name = z.string().trim().min(1).max(100);
const amount = z.int().min(1).max(MAX_AMOUNT);
const balance = z.int().min(-MAX_AMOUNT).max(MAX_AMOUNT);

/** The money that made a new debt, from or to a normal account. */
const firstTransferSchema = z.strictObject({
  direction: z.enum(['lent', 'borrowed']),
  accountId: z.uuid(),
  /** As in every transfer: what leaves one account, and what arrives. */
  amount,
  toAmount: amount.optional(),
  occurredOn: calendarDate,
});
export type FirstTransfer = z.infer<typeof firstTransferSchema>;

export const createAccountSchema = z
  .strictObject({
    ...clientId,
    name,
    type: z.enum(accountType.enumValues),
    currency: z.enum(currency.enumValues),
    openingBalance: balance.default(0),
    transfer: firstTransferSchema.optional(),
  })
  .refine(({ type, transfer }) => !transfer || type === 'debt', {
    path: ['transfer'],
    error: 'only a debt starts with a transfer',
  });
export type CreateAccount = z.infer<typeof createAccountSchema>;

/**
 * The currency is fixed, because it gives existing amounts their meaning. The
 * service also refuses a change between a debt and a normal account.
 */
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

const entryFields = {
  accountId: z.uuid(),
  amount,
  categoryId: z.uuid().nullable().default(null),
};
const transferFields = {
  accountId: z.uuid(),
  amount,
  toAccountId: z.uuid(),
  toAmount: amount.optional(),
};

/** The money side is the same for recorded and for planned transactions. */
const withMoney = <Fields extends z.ZodRawShape>(fields: Fields) =>
  z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('income'), ...entryFields, ...fields }),
    z.strictObject({ type: z.literal('expense'), ...entryFields, ...fields }),
    z.strictObject({
      type: z.literal('transfer'),
      ...transferFields,
      ...fields,
    }),
  ]);
export type MoneyInput = z.infer<
  ReturnType<typeof withMoney<Record<never, never>>>
>;

const transactionFields = {
  occurredOn: calendarDate,
  description: z.string().trim().max(1000).default(''),
};

export const updateTransactionSchema = withMoney(transactionFields);
export type TransactionInput = z.infer<typeof updateTransactionSchema>;

export const createTransactionSchema = withMoney({
  ...clientId,
  ...transactionFields,
});
export type CreateTransaction = z.infer<typeof createTransactionSchema>;

const plannedFields = {
  title: z.string().trim().min(1).max(200),
  startOn: calendarDate,
  recurrence: recurrenceSchema.nullable().default(null),
  /** Counted from 00:00 on the due date. */
  reminders: reminderMinutes.default([]),
};
const endsAfterStart = (input: {
  startOn: string;
  recurrence: { until: string | null } | null;
}) => !input.recurrence?.until || input.recurrence.until >= input.startOn;
const endsAfterStartError = {
  path: ['recurrence', 'until'],
  error: 'must not be before startOn',
};

export const replacePlannedSchema = withMoney(plannedFields).refine(
  endsAfterStart,
  endsAfterStartError,
);
export type PlannedInput = z.infer<typeof replacePlannedSchema>;

export const createPlannedSchema = withMoney({
  ...clientId,
  ...plannedFields,
}).refine(endsAfterStart, endsAfterStartError);
export type CreatePlanned = z.infer<typeof createPlannedSchema>;

/** Names the due date, so that a repeated request cannot settle the next one. */
export const skipPlannedSchema = z.strictObject({ dueOn: calendarDate });
export type SkipPlanned = z.infer<typeof skipPlannedSchema>;

/** What was really paid can differ from the plan. */
export const recordPlannedSchema = z.strictObject({
  ...clientId,
  dueOn: calendarDate,
  occurredOn: calendarDate,
  amount,
  toAmount: amount.optional(),
});
export type RecordPlanned = z.infer<typeof recordPlannedSchema>;

const MAX_DUE_DAYS = 366;

export const listDueSchema = z
  .strictObject({ from: calendarDate, to: calendarDate })
  .refine(
    ({ from, to }) => from <= to && daysBetween(from, to) < MAX_DUE_DAYS,
    'from must not be after to, and the range is at most one year',
  );
export type ListDue = z.infer<typeof listDueSchema>;

const orderedRange = (range: { from?: string; to?: string }) =>
  !range.from || !range.to || range.from <= range.to;
const orderedRangeError = { path: ['to'], error: 'must not be before "from"' };

export const listTransactionsSchema = z
  .strictObject({
    from: calendarDate.optional(),
    to: calendarDate.optional(),
    type: z.enum(transactionType.enumValues).optional(),
    accountId: z.uuid().optional(),
    categoryId: z.uuid().optional(),
    limit: z.coerce.number().int().min(1).max(200).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine(orderedRange, orderedRangeError);
export type ListTransactions = z.infer<typeof listTransactionsSchema>;

export const summaryRangeSchema = z
  .strictObject({ from: calendarDate, to: calendarDate })
  .refine(orderedRange, orderedRangeError);
export type SummaryRange = z.infer<typeof summaryRangeSchema>;
