import { z } from 'zod';
import { taskPriority, taskStatus } from '../db/schema.js';
import { reminderMinutes } from '../reminders/reminder-rows.js';
import { clientId, hasChanges, NO_CHANGES } from '../shared/validation.js';

const title = z.string().trim().min(1).max(200);
const description = z.string().trim().max(5000);
const status = z.enum(taskStatus.enumValues);
const priority = z.enum(taskPriority.enumValues);
const optionalDate = z.iso.date().nullable();

export const createTaskSchema = z.strictObject({
  ...clientId,
  title,
  description: description.default(''),
  status: status.default('todo'),
  priority: priority.default('normal'),
  startOn: optionalDate.default(null),
  dueOn: optionalDate.default(null),
  /** Counted from 00:00 on the due date. */
  reminders: reminderMinutes.default([]),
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
  })
  .partial()
  .refine(hasChanges, NO_CHANGES);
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
  today: z.iso.date(),
  dueFrom: z.iso.date().optional(),
  dueTo: z.iso.date().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
export type ListTasks = z.infer<typeof listTasksSchema>;
