import { z } from 'zod';
import { calendarDate } from '../calendar/recurrence.schema.js';

export const exportRangeSchema = z
  .strictObject({
    from: calendarDate.optional(),
    to: calendarDate.optional(),
  })
  .refine(({ from, to }) => !from || !to || from <= to, {
    path: ['to'],
    error: 'must not be before "from"',
  });
export type ExportRange = z.infer<typeof exportRangeSchema>;
