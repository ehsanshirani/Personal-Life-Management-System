import { formatDate, today, type IsoDate } from "../calendar/jalali";
import { formatRecurrence, type Recurrence } from "../events/types";
import messages from "../messages/fa.json";
import { formatProgress, type ChecklistItem } from "./checklist";

export const TASK_STATUSES = [
  "todo",
  "in_progress",
  "done",
  "canceled",
] as const;
export const TASK_PRIORITIES = ["high", "normal", "low"] as const;
export const TASK_VIEWS = [
  "today",
  "overdue",
  "upcoming",
  "open",
  "done",
  "canceled",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export type TaskView = (typeof TASK_VIEWS)[number];

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  startOn: IsoDate | null;
  dueOn: IsoDate | null;
  /** An instant, unlike the dates above. */
  completedAt: string | null;
  /** Minutes before 00:00 on the due date. */
  reminders: number[];
  tags: string[];
  checklist: ChecklistItem[];
  /** Only an open task repeats. Closing it creates the next one. */
  recurrence: Recurrence | null;
}

export interface TaskPage {
  items: Task[];
  total: number;
}

/** A tag, and the number of open tasks that have it. */
export interface TaskTag {
  tag: string;
  count: number;
}

/** Undated tasks are only in this view, so opening it first hides nothing. */
export const DEFAULT_VIEW: TaskView = "open";

export function isOpen({ status }: Pick<Task, "status">): boolean {
  return status === "todo" || status === "in_progress";
}

export function isOverdue(task: Task, today: IsoDate): boolean {
  return isOpen(task) && task.dueOn !== null && task.dueOn < today;
}

/**
 * The change that completes or reopens a task. The next task of a repeating
 * one is not due before the date that is sent.
 */
export function toggleTask(task: Task, done: boolean) {
  return {
    method: "PATCH" as const,
    path: `/tasks/${task.id}`,
    body: done ? { status: "done", today: today() } : { status: "todo" },
  };
}

const t = messages.tasks;

/** Status, priority, dates, rule, and progress. Empty for a plain task. */
export function formatTaskDetails(task: Task): string {
  return [
    task.status === "in_progress" && t.statuses.in_progress,
    task.priority !== "normal" &&
      `${t.priority} ${t.priorities[task.priority]}`,
    task.startOn && `${t.startOn}: ${formatDate(task.startOn)}`,
    task.dueOn && `${t.dueOn}: ${formatDate(task.dueOn)}`,
    task.recurrence && formatRecurrence(task.recurrence),
    task.checklist.length > 0 &&
      `${t.checklist}: ${formatProgress(task.checklist)}`,
    task.completedAt &&
      `${t.completedOn} ${formatDate(today(new Date(task.completedAt)))}`,
  ]
    .filter(Boolean)
    .join(" \u00b7 ");
}
