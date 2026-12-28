import { z } from 'zod';
import { calendarDate } from '../calendar/recurrence.schema.js';
import { calendarSystem } from '../db/schema.js';

export const monthlyReportSchema = z.strictObject({
  /** Any day of the last month. */
  until: calendarDate,
  months: z.coerce.number().int().min(1).max(24).default(6),
  calendar: z.enum(calendarSystem.enumValues).default('jalali'),
});
export type MonthlyReport = z.infer<typeof monthlyReportSchema>;
