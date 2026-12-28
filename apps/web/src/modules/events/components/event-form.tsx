"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import {
  addDays,
  daysBetween,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import { TIME_ZONE, type IsoDate } from "@plms/shared/calendar/jalali";
import { JalaliDateField } from "@/modules/calendar/jalali-date-field";
import {
  checkUntil,
  readRecurrence,
  RecurrenceFields,
  toRecurrenceInput,
} from "@/modules/calendar/recurrence-fields";
import { ReminderField } from "@/modules/reminders/components/reminder-field";
import { Dialog } from "@/shared/components/dialog";
import {
  CheckboxField,
  Form,
  TextField,
  TimeField,
} from "@/shared/components/form";
import { useMutation } from "@/shared/use-mutation";
import type { PersonalEvent } from "@plms/shared/events/types";

const t = messages.events;

interface EventFormProps {
  event?: PersonalEvent;
  /** The day of a new event. */
  day: IsoDate;
  /** The calendar suggested for a new monthly or yearly rule. */
  system: CalendarSystem;
  onClose: () => void;
}

export function EventForm({ event, day, system, onClose }: EventFormProps) {
  // Chosen once per form, so that submitting again cannot record it twice.
  const [newId] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [startOn, setStartOn] = useState(event?.startOn ?? day);
  const [endOn, setEndOn] = useState(event?.endOn ?? day);
  const [allDay, setAllDay] = useState(!event?.time);
  const [startTime, setStartTime] = useState(event?.time?.start ?? "09:00");
  const [endTime, setEndTime] = useState(event?.time?.end ?? "10:00");
  const rule = event?.recurrence;
  const [repeat, setRepeat] = useState(() => toRecurrenceInput(system, rule));
  // Kept apart, because the same number means something else for each kind.
  const [allDayReminders, setAllDayReminders] = useState(
    event && !event.time ? event.reminders : [],
  );
  const [timedReminders, setTimedReminders] = useState(
    event?.time ? event.reminders : [],
  );
  const [submitted, setSubmitted] = useState(false);
  const { mutate, pending, error } = useMutation();

  const zone = event?.time?.zone ?? TIME_ZONE;
  const titleError = !title.trim() && messages.errors.required;
  const startTimeError = !allDay && !startTime && messages.errors.required;
  const endTimeError = !allDay && !endTime && messages.errors.required;
  const orderError =
    (endOn < startOn ||
      (!allDay && endOn === startOn && endTime < startTime)) &&
    t.endBeforeStart;
  const untilError = checkUntil(repeat, startOn);
  const show = (message: string | false) => (submitted && message) || undefined;

  function moveStart(next: IsoDate) {
    // The event keeps its length.
    if (endOn >= startOn) setEndOn(addDays(next, daysBetween(startOn, endOn)));
    setStartOn(next);
  }

  async function submit() {
    setSubmitted(true);
    if (
      titleError ||
      startTimeError ||
      endTimeError ||
      orderError ||
      untilError
    ) {
      return;
    }
    const body = {
      title,
      description,
      startOn,
      endOn,
      time: allDay ? null : { start: startTime, end: endTime, zone },
      recurrence: readRecurrence(repeat),
      reminders: allDay ? allDayReminders : timedReminders,
    };
    const saved = event
      ? await mutate({ method: "PUT", path: `/events/${event.id}`, body })
      : await mutate({
          method: "POST",
          path: "/events",
          body: { id: newId, ...body },
          conflict: t.conflict,
        });
    if (saved) onClose();
  }

  return (
    <Dialog title={event ? t.editTitle : t.new} onClose={onClose}>
      <Form
        onSubmit={submit}
        onCancel={onClose}
        pending={pending}
        error={error}
      >
        {rule && <p className="text-sm text-subtle">{t.editsAll}</p>}
        <TextField
          label={t.name}
          value={title}
          onChange={setTitle}
          error={show(titleError)}
          maxLength={200}
        />
        <JalaliDateField label={t.start} value={startOn} onChange={moveStart} />
        <JalaliDateField label={t.end} value={endOn} onChange={setEndOn} />
        <CheckboxField label={t.allDay} checked={allDay} onChange={setAllDay} />
        {!allDay && (
          <div className="grid grid-cols-2 gap-4">
            <TimeField
              label={t.startTime}
              value={startTime}
              onChange={setStartTime}
              error={show(startTimeError)}
            />
            <TimeField
              label={t.endTime}
              value={endTime}
              onChange={setEndTime}
              error={show(endTimeError)}
            />
          </div>
        )}
        {!allDay && zone !== TIME_ZONE && (
          <p className="text-sm text-subtle">
            {t.zone}: <bdi>{zone}</bdi>
          </p>
        )}
        <p role="alert" className="text-sm text-danger empty:hidden">
          {show(orderError)}
        </p>

        <RecurrenceFields
          value={repeat}
          onChange={setRepeat}
          startOn={startOn}
          error={show(untilError)}
        />
        <ReminderField
          allDay={allDay}
          value={allDay ? allDayReminders : timedReminders}
          onChange={allDay ? setAllDayReminders : setTimedReminders}
        />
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
