import { fromIsoDate, type IsoDate } from "../calendar/jalali";
import { toPersianDigits } from "../digits";
import messages from "../messages/fa.json";
import type { TaskPriority, TaskStatus } from "../tasks/types";

/** From Saturday to Friday. */
export interface TaskWeek {
  from: IsoDate;
  to: IsoDate;
  completed: number;
  /** Those of the completed ones that were completed after their due date. */
  late: number;
}

export interface TaskInsights {
  /** Oldest first. The last one is not over. */
  weeks: TaskWeek[];
  open: {
    total: number;
    overdue: number;
    undated: number;
    byStatus: Record<Extract<TaskStatus, "todo" | "in_progress">, number>;
    byPriority: Record<TaskPriority, number>;
  };
}

/** A day without its year. */
export function formatDay(date: IsoDate): string {
  const { month, day } = fromIsoDate(date);
  return `${toPersianDigits(day)} ${messages.calendar.months[month - 1]}`;
}

/** The first and the last day. A month that both share is written once. */
export function formatWeek({ from, to }: Pick<TaskWeek, "from" | "to">) {
  const [first, last] = [fromIsoDate(from), fromIsoDate(to)];
  const start =
    first.month === last.month ? toPersianDigits(first.day) : formatDay(from);
  return `${start} ${messages.events.to} ${formatDay(to)}`;
}
