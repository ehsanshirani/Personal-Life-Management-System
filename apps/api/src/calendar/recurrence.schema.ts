import { z } from 'zod';
import { calendarSystem, recurrenceFrequency } from '../db/schema.js';

/** The conversion between calendars is checked for these years. */
export const calendarDate = z.iso
  .date()
  .refine((value) => value >= '1900-01-01' && value <= '2199-12-31', {
    message: 'must be between 1900 and 2199',
  });

export const recurrenceSchema = z.strictObject({
  frequency: z.enum(recurrenceFrequency.enumValues),
  interval: z.number().int().min(1).max(99).default(1),
  calendar: z.enum(calendarSystem.enumValues),
  until: calendarDate.nullable().default(null),
});
