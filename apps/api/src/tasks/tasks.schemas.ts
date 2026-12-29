import { z } from 'zod';
import {
  calendarDate,
  recurrenceSchema,
} from '../calendar/recurrence.schema.js';
import { taskPriority, taskStatus } from '../db/schema.js';
import { tags } from '../notes/notes.schemas.js';
import { reminderMinutes } from '../reminders/reminder-rows.js';
import { clientId, hasChanges, NO_CHANGES } from '../shared/validation.js';

const title = z.string().trim().min(1).max(200);
const description = z.string().trim().max(5000);
const status = z.enum(taskStatus.enumValues);
const priority = z.enum(taskPriority.enumValues);
const optionalDate = calendarDate.nullable();
const checklist = z
  .array(
    z.strictObject({
      text: z.string().trim().min(1).max(200),
      done: z.boolean().default(false),
    }),
  )
  .max(50);
const recurrence = recurrenceSchema.nullable();

export const isClosed = (value: z.infer<typeof status>) =>
  value === 'done' || value === 'canceled';

export const createTaskSchema = z
  .strictObject({
    ...clientId,
    title,
    description: description.default(''),
    status: status.default('todo'),
    priority: priority.default('normal'),
    startOn: optionalDate.default(null),
    dueOn: optionalDate.default(null),
    /** Counted from 00:00 on the due date. */
    reminders: reminderMinutes.default([]),
    tags: tags.default([]),
    checklist: checklist.default([]),
    recurrence: recurrence.default(null),
  })
  .refine((task) => !task.recurrence || !isClosed(task.status), {
    path: ['recurrence'],
    message: 'only an open task can repeat',
  });
export type CreateTask = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z
  .strictObject({
    title,
    description,
    status,
    priority,
    startOn: optionalDate,
    dueOn: optionalDate,
    reminders: reminderMinutes,
    tags,
    checklist,
    recurrence,
    /** The date where the user is. The next due date is not before it. */
    today: calendarDate,
  })
  .partial()
  .refine(({ today: _today, ...changes }) => hasChanges(changes), NO_CHANGES);
export type UpdateTask = z.infer<typeof updateTaskSchema>;

export const TASK_VIEWS = [
  'open',
  'today',
  'upcoming',
  'overdue',
  'done',
  'canceled',
] as const;

export const listTasksSchema = z.strictObject({
  view: z.enum(TASK_VIEWS).default('open'),
  /** The date where the user is. The server cannot know it. */
  today: calendarDate,
  dueFrom: calendarDate.optional(),
  dueTo: calendarDate.optional(),
  tag: z.string().trim().max(50).default(''),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ListTasks = z.infer<typeof listTasksSchema>;
