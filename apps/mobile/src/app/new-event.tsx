import { today } from "@plms/shared/calendar/jalali";
import { toEventInput } from "@plms/shared/capture/prefill";
import type { Capture } from "@plms/shared/capture/types";
import {
  moveStart,
  newEventInput,
  readEvent,
  type EventInput,
} from "@plms/shared/events/event-input";
import messages from "@plms/shared/messages";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { useMutation } from "@/api/use-mutation";
import { useHandoff } from "@/capture/use-handoff";
import { ReminderField } from "@/events/reminder-field";
import { RepeatFields } from "@/events/repeat-fields";
import { DateField } from "@/ui/date-field";
import { CheckboxField, TextField } from "@/ui/fields";
import { FormScreen, useCloseForm } from "@/ui/form-screen";
import { TimeField } from "@/ui/time-field";

const t = messages.events;

function toInput(capture: Capture): EventInput {
  const { time, ...fields } = toEventInput(capture, today());
  return {
    ...newEventInput(fields.startOn),
    ...fields,
    ...(time && { allDay: false, startTime: time.start, endTime: time.end }),
  };
}

export default function NewEventScreen() {
  const handoff = useHandoff();
  // Chosen once per form, so that submitting again cannot record it twice.
  const [id] = useState(() => randomUUID());
  const [input, setInput] = useState(() =>
    handoff ? toInput(handoff.capture) : newEventInput(today()),
  );
  const [errors, setErrors] = useState<ReturnType<typeof readEvent>["errors"]>(
    {},
  );
  const { mutate, pending, error } = useMutation();
  const closeForm = useCloseForm();
  const hasErrors = Object.keys(errors).length > 0;
  const change = (part: Partial<EventInput>) =>
    setInput((current) => ({ ...current, ...part }));

  async function submit() {
    const { errors, body } = readEvent(input);
    setErrors(errors);
    if (!body) return;
    const saved = await mutate(
      { method: "POST", path: "/events", body: { id, ...body } },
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
        value={input.title}
        onChangeText={(title) => change({ title })}
        error={errors.title}
        maxLength={200}
      />
      <CheckboxField
        label={t.allDay}
        checked={input.allDay}
        onChange={(allDay) => change({ allDay })}
      />
      <DateField
        label={t.start}
        value={input.startOn}
        onChange={(startOn) =>
          setInput((current) => moveStart(current, startOn))
        }
      />
      {!input.allDay && (
        <TimeField
          label={t.startTime}
          value={input.startTime}
          onChange={(startTime) => change({ startTime })}
        />
      )}
      <DateField
        label={t.end}
        value={input.endOn}
        onChange={(endOn) => change({ endOn })}
        error={input.allDay ? errors.end : undefined}
      />
      {!input.allDay && (
        <TimeField
          label={t.endTime}
          value={input.endTime}
          onChange={(endTime) => change({ endTime })}
          error={errors.end}
        />
      )}
      <RepeatFields
        value={input.repeat}
        onChange={(repeat) => change({ repeat })}
        startOn={input.startOn}
        error={errors.until}
      />
      <ReminderField
        allDay={input.allDay}
        value={input.allDay ? input.allDayReminders : input.timedReminders}
        onChange={(reminders) =>
          change(
            input.allDay
              ? { allDayReminders: reminders }
              : { timedReminders: reminders },
          )
        }
      />
      <TextField
        multiline
        label={t.description}
        value={input.description}
        onChangeText={(description) => change({ description })}
        maxLength={5000}
      />
    </FormScreen>
  );
}
