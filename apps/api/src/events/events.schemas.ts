import { z } from 'zod';
import { daysBetween } from '../calendar/dates.js';
import { timeZone } from '../calendar/time-zone.schema.js';
import { calendarSystem, recurrenceFrequency } from '../db/schema.js';
import { reminderMinutes } from '../reminders/reminder-rows.js';
import { clientId } from '../shared/validation.js';

const MAX_DAYS = 366;

/** The conversion between calendars is checked for these years. */
const date = z.iso
  .date()
  .refine((value) => value >= '1900-01-01' && value <= '2199-12-31', {
    message: 'must be between 1900 and 2199',
  });
const clock = z.iso.time({ precision: -1 });

const eventFields = z.strictObject({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).default(''),
  startOn: date,
  endOn: date,
  /** Null for an all-day event. */
  time: z
    .strictObject({ start: clock, end: clock, zone: timeZone })
    .nullable()
    .default(null),
  recurrence: z
    .strictObject({
      frequency: z.enum(recurrenceFrequency.enumValues),
      interval: z.number().int().min(1).max(99).default(1),
      calendar: z.enum(calendarSystem.enumValues),
      until: date.nullable().default(null),
    })
    .nullable()
    .default(null),
  reminders: reminderMinutes.default([]),
});
export type EventFields = z.infer<typeof eventFields>;

function checkOrder(event: EventFields, context: z.RefinementCtx) {
  const fail = (path: string[], message: string) =>
    context.addIssue({ code: 'custom', path, message });

  const days = daysBetween(event.startOn, event.endOn);
  if (days < 0) fail(['endOn'], 'must not be before startOn');
  if (days >= MAX_DAYS) fail(['endOn'], 'the event is too long');
  if (days === 0 && event.time && event.time.end < event.time.start) {
    fail(['time', 'end'], 'must not be before start');
  }
  if (event.time && event.reminders.some((minutes) => minutes < 0)) {
    fail(['reminders'], 'must not be after the start of a timed event');
  }
  const until = event.recurrence?.until;
  if (until && until < event.startOn) {
    fail(['recurrence', 'until'], 'must not be before startOn');
  }
}

export const createEventSchema = eventFields
  .extend(clientId)
  .superRefine(checkOrder);
export type CreateEvent = z.infer<typeof createEventSchema>;

/** Replaces the whole event, because its fields depend on each other. */
export const replaceEventSchema = eventFields.superRefine(checkOrder);

export const listEventsSchema = z
  .strictObject({
    from: date,
    to: date,
    /** Where the user is. Timed events are returned in this zone. */
    timeZone,
  })
  .refine(
    ({ from, to }) => from <= to && daysBetween(from, to) < MAX_DAYS,
    'from must not be after to, and the range is at most one year',
  );
export type ListEvents = z.infer<typeof listEventsSchema>;
