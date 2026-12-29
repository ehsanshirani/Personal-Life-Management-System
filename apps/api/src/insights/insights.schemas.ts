import { z } from 'zod';
import { calendarDate } from '../calendar/recurrence.schema.js';
import { timeZone } from '../calendar/time-zone.schema.js';
import { calendarSystem } from '../db/schema.js';

export const taskInsightsSchema = z.strictObject({
  /** The date where the user is. The last week contains it. */
  until: calendarDate,
  weeks: z.coerce.number().int().min(1).max(26).default(8),
  /** Decides on which day a task was completed. */
  timeZone,
});
export type TaskInsights = z.infer<typeof taskInsightsSchema>;

export const cashFlowSchema = z.strictObject({
  /** The date where the user is. The first month contains it. */
  from: calendarDate,
  months: z.coerce.number().int().min(1).max(12).default(6),
  calendar: z.enum(calendarSystem.enumValues).default('jalali'),
});
export type CashFlow = z.infer<typeof cashFlowSchema>;
