import { today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { TASK_PRIORITIES, type TaskPriority } from "@plms/shared/tasks/types";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { useMutation } from "@/api/use-mutation";
import { OptionalDateField } from "@/ui/date-field";
import { ChoiceField, TextField } from "@/ui/fields";
import { FormScreen, useCloseForm } from "@/ui/form-screen";

const t = messages.tasks;

export default function NewTaskScreen() {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [id] = useState(() => randomUUID());
  const [date] = useState(() => today());
  const [title, setTitle] = useState("");
  const [dueOn, setDueOn] = useState<string | null>(date);
  const [priority, setPriority] = useState<TaskPriority>("normal");
  const [description, setDescription] = useState("");
  const [titleError, setTitleError] = useState<string>();
  const { mutate, pending, error } = useMutation();
  const closeForm = useCloseForm();

  async function submit() {
    setTitleError(title.trim() ? undefined : messages.errors.required);
    if (!title.trim()) return;
    const saved = await mutate(
      {
        method: "POST",
        path: "/tasks",
        body: { id, title, dueOn, priority, description },
      },
      { conflict: t.conflict },
    );
    if (saved) closeForm();
  }

  return (
    <FormScreen title={t.new} pending={pending} error={error} onSubmit={submit}>
      <TextField
        label={t.name}
        value={title}
        onChangeText={setTitle}
        error={titleError}
        maxLength={200}
      />
      <OptionalDateField
        label={t.dueOn}
        value={dueOn}
        initial={date}
        onChange={setDueOn}
      />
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
    </FormScreen>
  );
}
