import { today } from "@plms/shared/calendar/jalali";
import { newEventInput } from "@plms/shared/events/event-input";
import messages from "@plms/shared/messages";
import { areTagsValid, parseTags } from "@plms/shared/notes/tags";
import { isChecklistValid, parseChecklist } from "@plms/shared/tasks/checklist";
import { TASK_PRIORITIES, type TaskPriority } from "@plms/shared/tasks/types";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { useMutation } from "@/api/use-mutation";
import { useHandoff } from "@/capture/use-handoff";
import { RepeatFields } from "@/events/repeat-fields";
import { OptionalDateField } from "@/ui/date-field";
import { ChoiceField, TextField } from "@/ui/fields";
import { FormScreen, useCloseForm } from "@/ui/form-screen";
import { Text } from "@/ui/text";

const t = messages.tasks;

type Errors = Partial<Record<"title" | "until" | "checklist" | "tags", string>>;

export default function NewTaskScreen() {
  const handoff = useHandoff();
  // Chosen once per form, so that submitting again cannot record it twice.
  const [id] = useState(() => randomUUID());
  const [date] = useState(() => today());
  const [title, setTitle] = useState(handoff?.capture.title ?? "");
  const [dueOn, setDueOn] = useState<string | null>(
    handoff ? handoff.capture.date : date,
  );
  const [priority, setPriority] = useState<TaskPriority>("normal");
  const [description, setDescription] = useState("");
  const [repeat, setRepeat] = useState(() => newEventInput(date).repeat);
  const [stepsText, setStepsText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const { mutate, pending, error } = useMutation();
  const closeForm = useCloseForm();
  const hasErrors = Object.keys(errors).length > 0;

  async function submit() {
    const { frequency } = repeat;
    // The rule counts from the due date.
    const recurrence =
      dueOn === null || frequency === "none" ? null : { ...repeat, frequency };
    const checklist = parseChecklist(stepsText);
    const tags = parseTags(tagsText);

    const errors: Errors = {};
    if (!title.trim()) errors.title = messages.errors.required;
    if (dueOn && recurrence?.until && recurrence.until < dueOn) {
      errors.until = t.untilBeforeDue;
    }
    if (!isChecklistValid(checklist)) errors.checklist = t.checklistInvalid;
    if (!areTagsValid(tags)) errors.tags = messages.notes.tagsInvalid;
    setErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const saved = await mutate(
      {
        method: "POST",
        path: "/tasks",
        body: {
          id,
          title,
          dueOn,
          priority,
          description,
          recurrence,
          checklist,
          tags,
        },
      },
      { conflict: t.conflict },
    );
    if (!saved) return;
    handoff?.onSaved();
    closeForm();
  }

  return (
    <FormScreen
      title={t.new}
      pending={pending}
      // The form is long, so the field with the error can be out of sight.
      error={hasErrors ? messages.errors.invalid : error}
      onSubmit={submit}
    >
      <TextField
        label={t.name}
        value={title}
        onChangeText={setTitle}
        error={errors.title}
        maxLength={200}
      />
      <OptionalDateField
        label={t.dueOn}
        value={dueOn}
        initial={date}
        onChange={setDueOn}
      />
      {dueOn !== null && (
        <RepeatFields
          value={repeat}
          onChange={setRepeat}
          startOn={dueOn}
          error={errors.until}
        />
      )}
      <ChoiceField
        label={t.priority}
        value={priority}
        onChange={setPriority}
        options={TASK_PRIORITIES.map((value) => ({
          value,
          label: t.priorities[value],
        }))}
      />
      <TextField
        multiline
        label={t.description}
        value={description}
        onChangeText={setDescription}
        maxLength={5000}
      />
      <TextField
        multiline
        label={t.checklist}
        value={stepsText}
        onChangeText={setStepsText}
        error={errors.checklist}
        hint={
          <Text size="small" color="subtle">
            {t.checklistHint}
          </Text>
        }
      />
      <TextField
        label={messages.notes.tags}
        value={tagsText}
        onChangeText={setTagsText}
        error={errors.tags}
        hint={
          <Text size="small" color="subtle">
            {messages.notes.tagsHint}
          </Text>
        }
      />
    </FormScreen>
  );
}
