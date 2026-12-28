"use client";

import { useState } from "react";
import messages from "@/messages/fa.json";
import { formatDate, today as dateOf } from "@/modules/calendar/jalali";
import type { IsoDate } from "@/modules/calendar/jalali";
import { DeleteDialog, FormError } from "@/shared/components/dialog";
import { card, primaryButton, quietButton } from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";
import { isOverdue, type Task, type TaskView } from "../types";
import { TaskForm } from "./task-form";

const t = messages.tasks;

type OpenDialog =
  { kind: "create" } | { kind: "edit" | "delete"; task: Task } | null;

interface TaskListProps {
  tasks: Task[];
  view: TaskView;
  today: IsoDate;
}

export function TaskList({ tasks, view, today }: TaskListProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { mutate, pending, error } = useMutation();
  const close = () => setDialog(null);

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        className={`${primaryButton} self-start`}
        onClick={() => setDialog({ kind: "create" })}
      >
        {t.new}
      </button>
      <FormError message={error} />

      {tasks.length === 0 ? (
        <p className={`${card} p-8 text-center text-subtle`}>{t.empty[view]}</p>
      ) : (
        <ul className={`${card} divide-y divide-border`}>
          {tasks.map((task) => (
            <li
              key={task.id}
              className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2 ps-2 pe-4"
            >
              <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
                <input
                  type="checkbox"
                  className="size-5 cursor-pointer accent-primary"
                  aria-label={`${t.markDone} ${task.title}`}
                  checked={task.status === "done"}
                  disabled={pending}
                  onChange={(event) =>
                    mutate({
                      method: "PATCH",
                      path: `/tasks/${task.id}`,
                      body: { status: event.target.checked ? "done" : "todo" },
                    })
                  }
                />
              </label>
              <div className="min-w-0 flex-1 basis-48">
                <p
                  className={`font-medium wrap-anywhere ${task.status === "done" || task.status === "canceled" ? "text-subtle line-through" : ""}`}
                >
                  {task.title}
                </p>
                <TaskDetails task={task} today={today} />
                {task.description && (
                  <p className="text-sm whitespace-pre-line text-subtle wrap-anywhere">
                    {task.description}
                  </p>
                )}
              </div>
              <div className="flex">
                <button
                  type="button"
                  className={quietButton}
                  aria-label={`${messages.common.edit} ${task.title}`}
                  onClick={() => setDialog({ kind: "edit", task })}
                >
                  {messages.common.edit}
                </button>
                <button
                  type="button"
                  className={quietButton}
                  aria-label={`${messages.common.delete} ${task.title}`}
                  onClick={() => setDialog({ kind: "delete", task })}
                >
                  {messages.common.delete}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {(dialog?.kind === "create" || dialog?.kind === "edit") && (
        <TaskForm
          task={dialog.kind === "edit" ? dialog.task : undefined}
          defaultDueOn={view === "today" ? today : null}
          today={today}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteDialog
          title={t.deleteTitle}
          body={t.deleteBody}
          path={`/tasks/${dialog.task.id}`}
          onClose={close}
        />
      )}
    </div>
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
