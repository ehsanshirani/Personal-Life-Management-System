"use client";

import type { ReactNode } from "react";
import messages from "@/messages/fa.json";
import {
  formatDate,
  today as dateOf,
  type IsoDate,
} from "@/modules/calendar/jalali";
import { isOverdue, type Task } from "../types";

const t = messages.tasks;

interface TaskItemProps {
  task: Task;
  today: IsoDate;
  disabled: boolean;
  onToggle: (done: boolean) => void;
  /** Shown below the title and details. */
  description?: ReactNode;
  actions?: ReactNode;
}

export function TaskItem({
  task,
  today,
  disabled,
  onToggle,
  description,
  actions,
}: TaskItemProps) {
  const isClosed = task.status === "done" || task.status === "canceled";
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2 ps-2 pe-4">
      <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          className="size-5 cursor-pointer accent-primary"
          aria-label={`${t.markDone} ${task.title}`}
          checked={task.status === "done"}
          disabled={disabled}
          onChange={(event) => onToggle(event.target.checked)}
        />
      </label>
      <div className="min-w-0 flex-1 basis-48">
        <p
          className={`font-medium wrap-anywhere ${isClosed ? "text-subtle line-through" : ""}`}
        >
          {task.title}
        </p>
        <TaskDetails task={task} today={today} />
        {description}
      </div>
      {actions}
    </li>
  );
}

function TaskDetails({ task, today }: { task: Task; today: IsoDate }) {
  const overdue = isOverdue(task, today);
  const details = [
    task.status === "in_progress" && t.statuses.in_progress,
    task.priority !== "normal" &&
      `${t.priority} ${t.priorities[task.priority]}`,
    task.startOn && `${t.startOn}: ${formatDate(task.startOn)}`,
    task.dueOn && `${t.dueOn}: ${formatDate(task.dueOn)}`,
    task.completedAt &&
      `${t.completedOn} ${formatDate(dateOf(new Date(task.completedAt)))}`,
  ].filter(Boolean);

  if (details.length === 0) return null;
  return (
    <p className="text-sm text-subtle">
      {overdue && (
        <span className="font-medium text-danger">{t.overdue} · </span>
      )}
      {details.join(" · ")}
    </p>
  );
}
