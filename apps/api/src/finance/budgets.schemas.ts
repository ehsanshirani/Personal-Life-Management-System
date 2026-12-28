import { z } from 'zod';
import { calendarDate } from '../calendar/recurrence.schema.js';
import { currency } from '../db/schema.js';
import { MAX_AMOUNT } from './finance.schemas.js';

export const setBudgetSchema = z.strictObject({
  /** Null for the expenses of all categories together. */
  categoryId: z.uuid().nullable(),
  currency: z.enum(currency.enumValues),
  /** The first day of the first month with this limit. */
  startsOn: calendarDate,
  /** Null ends the budget. */
  amount: z.int().min(1).max(MAX_AMOUNT).nullable(),
});
export type SetBudget = z.infer<typeof setBudgetSchema>;
