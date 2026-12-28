import { z } from 'zod';
import { timeZone } from '../calendar/time-zone.schema.js';

export const listRemindersSchema = z.strictObject({
  /** Where the user is. Decides when an all-day event or a task starts. */
  timeZone,
});
export type ListReminders = z.infer<typeof listRemindersSchema>;

export const dismissReminderSchema = z.strictObject({
  /** The remindAt that the user has seen. Later ones still come. */
  through: z.iso.datetime(),
});
export type DismissReminder = z.infer<typeof dismissReminderSchema>;
