"use client";

import type { ReactNode } from "react";
import messages from "@plms/shared/messages";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import {
  formatTaskDetails,
  isOverdue,
  type Task,
} from "@plms/shared/tasks/types";

const t = messages.tasks;

interface TaskItemProps {
  task: Task;
  today: IsoDate;
  disabled: boolean;
  onToggle: (done: boolean) => void;
  /** Shown below the title, details, and tags. */
  children?: ReactNode;
  actions?: ReactNode;
}

export function TaskItem({
  task,
  today,
  disabled,
  onToggle,
  children,
  actions,
}: TaskItemProps) {
  const isClosed = task.status === "done" || task.status === "canceled";
  return (
    <li className="flex flex-wrap items-start gap-x-2 gap-y-1 py-2 ps-2 pe-4">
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
      <div className="flex min-h-11 min-w-0 flex-1 basis-48 flex-col justify-center">
        <p
          className={`font-medium wrap-anywhere ${isClosed ? "text-subtle line-through" : ""}`}
        >
          {task.title}
        </p>
        <TaskDetails task={task} today={today} />
        {task.tags.length > 0 && (
          <ul
            aria-label={messages.notes.tags}
            className="my-1 flex flex-wrap gap-2"
          >
            {task.tags.map((tag) => (
              <li
                key={tag}
                dir="auto"
                className="rounded-md bg-muted px-2 py-0.5 text-sm wrap-anywhere"
              >
                {tag}
              </li>
            ))}
          </ul>
        )}
        {children}
      </div>
      {actions}
    </li>
  );
}

function TaskDetails({ task, today }: { task: Task; today: IsoDate }) {
  const overdue = isOverdue(task, today);
  const details = formatTaskDetails(task);

  if (!details) return null;
  return (
    <p className="text-sm text-subtle">
      {overdue && (
        <span className="font-medium text-danger">{t.overdue} · </span>
      )}
      {details}
    </p>
  );
}
