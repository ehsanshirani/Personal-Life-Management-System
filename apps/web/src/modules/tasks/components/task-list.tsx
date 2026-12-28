"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { DeleteDialog, FormError } from "@/shared/components/dialog";
import { card, primaryButton, quietButton } from "@/shared/components/styles";
import { useMutation } from "@/shared/use-mutation";
import { toggleTask, type Task, type TaskView } from "@plms/shared/tasks/types";
import { TaskForm } from "./task-form";
import { TaskItem } from "./task-item";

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
            <TaskItem
              key={task.id}
              task={task}
              today={today}
              disabled={pending}
              onToggle={(done) => mutate(toggleTask(task, done))}
              description={
                task.description && (
                  <p className="text-sm whitespace-pre-line text-subtle wrap-anywhere">
                    {task.description}
                  </p>
                )
              }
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
            />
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
