"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { DeleteDialog, FormError } from "@/shared/components/dialog";
import { card, primaryButton, quietButton } from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";
import { tickItem } from "@plms/shared/tasks/checklist";
import { toggleTask, type Task, type TaskView } from "@plms/shared/tasks/types";
import { TaskChecklist } from "./task-checklist";
import { TaskForm } from "./task-form";
import { TaskItem } from "./task-item";

const t = messages.tasks;

type OpenDialog =
  { kind: "create" } | { kind: "edit" | "delete"; task: Task } | null;

interface TaskListProps {
  tasks: Task[];
  view: TaskView;
  /** The list has only tasks with a chosen tag. */
  isFiltered: boolean;
  today: IsoDate;
}

export function TaskList({ tasks, view, isFiltered, today }: TaskListProps) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const { mutate, pending, error } = useMutation();
  // A tick sends the whole checklist. Until the page has refreshed, it would
  // send the old one and undo the tick before it.
  const [outdated, setOutdated] = useState<Task[]>();
  const disabled = pending || outdated === tasks;
  const close = () => setDialog(null);

  async function send(change: Parameters<typeof mutate>[0]) {
    if (await mutate(change)) setOutdated(tasks);
  }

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
        <p className={`${card} p-8 text-center text-subtle`}>
          {isFiltered ? t.noResults : t.empty[view]}
        </p>
      ) : (
        <ul className={`${card} divide-y divide-border`}>
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              today={today}
              disabled={disabled}
              onToggle={(done) => send(toggleTask(task, done))}
              actions={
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
              }
            >
              {task.description && (
                <p className="text-sm whitespace-pre-line text-subtle wrap-anywhere">
                  {task.description}
                </p>
              )}
              <TaskChecklist
                task={task}
                disabled={disabled}
                onTick={(index, done) => send(tickItem(task, index, done))}
              />
            </TaskItem>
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
          body={dialog.task.recurrence ? t.deleteRepeatingBody : t.deleteBody}
          path={`/tasks/${dialog.task.id}`}
          onClose={close}
        />
      )}
    </div>
  );
}
