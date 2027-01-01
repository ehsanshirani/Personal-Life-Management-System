"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import {
  today as currentDate,
  type IsoDate,
} from "@plms/shared/calendar/jalali";
import { areTagsValid, formatTags, parseTags } from "@plms/shared/notes/tags";
import { OptionalJalaliDateField } from "@/modules/calendar/jalali-date-field";
import {
  checkUntil,
  readRecurrence,
  RecurrenceFields,
  toRecurrenceInput,
} from "@/modules/calendar/recurrence-fields";
import { ReminderField } from "@/modules/reminders/components/reminder-field";
import { Dialog } from "@/shared/components/dialog";
import { Form, SelectField, TextField } from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import {
  isOpen,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "@plms/shared/tasks/types";
import { ChecklistEditor } from "./checklist-editor";

const t = messages.tasks;

interface TaskFormProps {
  task?: Task;
  /** The title suggested for a new task. */
  defaultTitle?: string;
  /** The due date suggested for a new task. */
  defaultDueOn: IsoDate | null;
  today: IsoDate;
  /** Called before onClose when it is stored. */
  onSaved?: () => void;
  onClose: () => void;
}

export function TaskForm({
  task,
  defaultTitle = "",
  defaultDueOn,
  today,
  onSaved,
  onClose,
}: TaskFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [newId] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState(task?.title ?? defaultTitle);
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "todo");
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? "normal",
  );
  const [startOn, setStartOn] = useState(task?.startOn ?? null);
  const [dueOn, setDueOn] = useState(task ? task.dueOn : defaultDueOn);
  const [reminders, setReminders] = useState(task?.reminders ?? []);
  const [tagsText, setTagsText] = useState(() => formatTags(task?.tags ?? []));
  const [checklist, setChecklist] = useState(task?.checklist ?? []);
  const [repeat, setRepeat] = useState(() =>
    toRecurrenceInput("jalali", task?.recurrence),
  );
  const [showMore, setShowMore] = useState(() => hasMore(task));
  const [errors, setErrors] = useState<{
    title?: string;
    until?: string;
    tags?: string;
  }>({});
  const { mutate, pending, error } = useMutation();
  const datesReversed = startOn !== null && dueOn !== null && startOn > dueOn;
  // A task that is open until this form closes it still passes its rule on.
  const canRepeat =
    dueOn !== null && (isOpen({ status }) || (task && isOpen(task)));
  const recurrence = canRepeat ? readRecurrence(repeat) : null;

  async function submit() {
    const tags = parseTags(tagsText);
    const hasTitle = title.trim() !== "";
    const hasValidTags = areTagsValid(tags);
    const hasValidUntil =
      !recurrence || dueOn === null || !checkUntil(repeat, dueOn);
    setErrors({
      ...(!hasTitle && { title: messages.errors.required }),
      ...(!hasValidTags && { tags: messages.notes.tagsInvalid }),
      ...(!hasValidUntil && { until: t.untilBeforeDue }),
    });
    if (datesReversed || !hasValidTags || !hasValidUntil) setShowMore(true);
    if (datesReversed || !hasTitle || !hasValidTags || !hasValidUntil) return;

    const body = {
      title,
      description,
      status,
      priority,
      startOn,
      dueOn,
      // They count from the due date, so without one there is nothing to keep.
      reminders: dueOn === null ? [] : reminders,
      tags,
      checklist: checklist.filter((item) => item.text.trim()),
      recurrence,
    };
    const saved = task
      ? await mutate({
          method: "PATCH",
          path: `/tasks/${task.id}`,
          body: { ...body, today: currentDate() },
        })
      : await mutate({
          method: "POST",
          path: "/tasks",
          body: { id: newId, ...body },
          conflict: t.conflict,
        });
    if (!saved) return;
    onSaved?.();
    onClose();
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
          error={errors.title}
          maxLength={200}
        />
        <OptionalJalaliDateField
          label={t.dueOn}
          value={dueOn}
          initial={startOn ?? today}
          onChange={setDueOn}
        />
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
        {recurrence && status === "canceled" && (
          <p role="status" className="text-sm text-subtle">
            {t.cancelRepeatHint}
          </p>
        )}
        <details
          open={showMore}
          onToggle={(event) => setShowMore(event.currentTarget.open)}
        >
          <summary className="w-fit cursor-pointer py-3 text-sm font-medium">
            {t.more}
          </summary>
          <div className="mt-2 flex flex-col gap-4">
            <OptionalJalaliDateField
              label={t.startOn}
              value={startOn}
              initial={dueOn !== null && dueOn < today ? dueOn : today}
              onChange={setStartOn}
            />
            <p role="alert" className="text-sm text-danger empty:hidden">
              {datesReversed && t.datesReversed}
            </p>
            {canRepeat && (
              <RecurrenceFields
                value={repeat}
                onChange={setRepeat}
                startOn={dueOn}
                error={errors.until}
              />
            )}
            {recurrence && (
              <p className="text-sm text-subtle">{t.repeatHint}</p>
            )}
            {dueOn === null ? (
              <p className="text-sm text-subtle">{t.needsDueOn}</p>
            ) : (
              <ReminderField allDay value={reminders} onChange={setReminders} />
            )}
            <ChecklistEditor value={checklist} onChange={setChecklist} />
            <TextField
              label={messages.notes.tags}
              hint={messages.notes.tagsHint}
              value={tagsText}
              onChange={setTagsText}
              error={errors.tags}
              autoDir
            />
            <TextField
              multiline
              label={t.description}
              value={description}
              onChange={setDescription}
              maxLength={5000}
            />
          </div>
        </details>
      </Form>
    </Dialog>
  );
}

/** Fields that would be hidden must not hold something the user cannot see. */
const hasMore = (task: Task | undefined) =>
  task !== undefined &&
  Boolean(
    task.startOn ||
    task.recurrence ||
    task.reminders.length ||
    task.checklist.length ||
    task.tags.length ||
    task.description,
  );
