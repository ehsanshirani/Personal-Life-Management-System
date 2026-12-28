"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { OptionalJalaliDateField } from "@/modules/calendar/jalali-date-field";
import { ReminderField } from "@/modules/reminders/components/reminder-field";
import { Dialog } from "@/shared/components/dialog";
import { Form, SelectField, TextField } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "@plms/shared/tasks/types";

const t = messages.tasks;

interface TaskFormProps {
  task?: Task;
  /** The due date suggested for a new task. */
  defaultDueOn: IsoDate | null;
  today: IsoDate;
  onClose: () => void;
}

export function TaskForm({
  task,
  defaultDueOn,
  today,
  onClose,
}: TaskFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [newId] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "todo");
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? "normal",
  );
  const [startOn, setStartOn] = useState(task?.startOn ?? null);
  const [dueOn, setDueOn] = useState(task ? task.dueOn : defaultDueOn);
  const [reminders, setReminders] = useState(task?.reminders ?? []);
  const [titleError, setTitleError] = useState<string>();
  const { mutate, pending, error } = useMutation();
  const datesReversed = startOn !== null && dueOn !== null && startOn > dueOn;

  async function submit() {
    setTitleError(title.trim() ? undefined : messages.errors.required);
    if (!title.trim() || datesReversed) return;

    const body = {
      title,
      description,
      status,
      priority,
      startOn,
      dueOn,
      // They count from the due date, so without one there is nothing to keep.
      reminders: dueOn === null ? [] : reminders,
    };
    const saved = task
      ? await mutate({ method: "PATCH", path: `/tasks/${task.id}`, body })
      : await mutate({
          method: "POST",
          path: "/tasks",
          body: { id: newId, ...body },
          conflict: t.conflict,
        });
    if (saved) onClose();
  }

  return (
    <Dialog title={task ? t.editTitle : t.new} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
        <TextField
          label={t.name}
          value={title}
          onChange={setTitle}
          error={titleError}
          maxLength={200}
        />
        <OptionalJalaliDateField
          label={t.dueOn}
          value={dueOn}
          initial={startOn ?? today}
          onChange={setDueOn}
        />
        <OptionalJalaliDateField
          label={t.startOn}
          value={startOn}
          initial={dueOn !== null && dueOn < today ? dueOn : today}
          onChange={setStartOn}
        />
        <p role="alert" className="text-sm text-danger empty:hidden">
          {datesReversed && t.datesReversed}
        </p>
        <div className="grid grid-cols-2 gap-4">
          <SelectField
            label={t.priority}
            value={priority}
            onChange={setPriority}
            options={TASK_PRIORITIES.map((value) => ({
              value,
              label: t.priorities[value],
            }))}
          />
          <SelectField
            label={t.status}
            value={status}
            onChange={setStatus}
            options={TASK_STATUSES.map((value) => ({
              value,
              label: t.statuses[value],
            }))}
          />
        </div>
        {dueOn !== null && (
          <ReminderField allDay value={reminders} onChange={setReminders} />
        )}
        <TextField
          multiline
          label={t.description}
          value={description}
          onChange={setDescription}
          maxLength={5000}
        />
      </Form>
    </Dialog>
  );
}
