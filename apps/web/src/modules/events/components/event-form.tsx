"use client";

import { useState } from "react";
import messages from "@plms/shared/messages";
import {
  addDays,
  CALENDAR_SYSTEMS,
  daysBetween,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import { TIME_ZONE, type IsoDate } from "@plms/shared/calendar/jalali";
import {
  JalaliDateField,
  OptionalJalaliDateField,
} from "@/modules/calendar/jalali-date-field";
import { ReminderField } from "@/modules/reminders/components/reminder-field";
import { Dialog } from "@/shared/components/dialog";
import {
  CheckboxField,
  Form,
  SelectField,
  TextField,
  TimeField,
} from "@/shared/components/form";
import { toPersianDigits } from "@plms/shared/digits";
import { useMutation } from "@/shared/use-mutation";
import {
  FREQUENCIES,
  isCalendarDependent,
  type Frequency,
  type PersonalEvent,
} from "@plms/shared/events/types";

const t = messages.events;
const INTERVALS = Array.from({ length: 12 }, (_, index) => index + 1);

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
  const [frequency, setFrequency] = useState<Frequency | "none">(
    rule?.frequency ?? "none",
  );
  const [interval, setInterval] = useState(rule?.interval ?? 1);
  const [calendar, setCalendar] = useState(rule?.calendar ?? system);
  const [until, setUntil] = useState(rule?.until ?? null);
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
  const untilError =
    frequency !== "none" &&
    until !== null &&
    until < startOn &&
    t.untilBeforeStart;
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
      recurrence:
        frequency === "none" ? null : { frequency, interval, calendar, until },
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

        <SelectField
          label={t.repeat}
          value={frequency}
          onChange={setFrequency}
          options={[
            { value: "none", label: t.noRepeat },
            ...FREQUENCIES.map((value) => ({
              value,
              label: t.frequencies[value],
            })),
          ]}
        />
        {frequency !== "none" && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <SelectField
                label={t.interval}
                value={String(interval)}
                onChange={(value) => setInterval(Number(value))}
                options={[...new Set([...INTERVALS, interval])].map(
                  (value) => ({
                    value: String(value),
                    label: `${toPersianDigits(value)} ${t.units[frequency]}`,
                  }),
                )}
              />
              {isCalendarDependent(frequency) && (
                <SelectField
                  label={t.ruleCalendar}
                  value={calendar}
                  onChange={setCalendar}
                  options={CALENDAR_SYSTEMS.map((value) => ({
                    value,
                    label: messages.calendar.systems[value],
                  }))}
                />
              )}
            </div>
            <OptionalJalaliDateField
              label={t.lastDate}
              value={until}
              initial={startOn}
              onChange={setUntil}
            />
            <p role="alert" className="text-sm text-danger empty:hidden">
              {show(untilError)}
            </p>
          </>
        )}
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
