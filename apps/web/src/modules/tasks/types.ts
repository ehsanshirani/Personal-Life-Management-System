import type { IsoDate } from "@/modules/calendar/jalali";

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
}

export interface TaskPage {
  items: Task[];
  total: number;
}

/** Undated tasks are only in this view, so opening it first hides nothing. */
export const DEFAULT_VIEW: TaskView = "open";

export function isOverdue(task: Task, today: IsoDate): boolean {
  const isOpen = task.status === "todo" || task.status === "in_progress";
  return isOpen && task.dueOn !== null && task.dueOn < today;
}

export function tasksHref(view: TaskView, page = 1): string {
  const params = new URLSearchParams({ view });
  if (page > 1) params.set("page", String(page));
  return `/tasks?${params}`;
}

/** The change that completes or reopens a task. */
export function toggleTask(task: Task, done: boolean) {
  return {
    method: "PATCH" as const,
    path: `/tasks/${task.id}`,
    body: { status: done ? "done" : "todo" },
  };
}
