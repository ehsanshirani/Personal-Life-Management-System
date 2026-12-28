import { addDays, daysBetween } from "../calendar/calendar-system";
import { TIME_ZONE, type IsoDate } from "../calendar/jalali";
import messages from "../messages/fa.json";
import type { Frequency, Recurrence } from "./types";

/** The other choices stay while the user tries "none". */
export type RepeatInput = Omit<Recurrence, "frequency"> & {
  frequency: Frequency | "none";
};

/** What the user has typed and chosen about a new event. */
export interface EventInput {
  title: string;
  description: string;
  startOn: IsoDate;
  endOn: IsoDate;
  allDay: boolean;
  /** HH:MM */
  startTime: string;
  endTime: string;
  repeat: RepeatInput;
  // Kept apart, because the same number means something else for each kind.
  allDayReminders: number[];
  timedReminders: number[];
}

export function newEventInput(day: IsoDate): EventInput {
  return {
    title: "",
    description: "",
    startOn: day,
    endOn: day,
    allDay: true,
    startTime: "09:00",
    endTime: "10:00",
    repeat: {
      frequency: "none",
      interval: 1,
      calendar: "jalali",
      until: null,
    },
    allDayReminders: [],
    timedReminders: [],
  };
}

/** Moves the start. The event keeps its length. */
export function moveStart(input: EventInput, startOn: IsoDate): EventInput {
  const length = daysBetween(input.startOn, input.endOn);
  const endOn = length >= 0 ? addDays(startOn, length) : input.endOn;
  return { ...input, startOn, endOn };
}

/** Returns the body for the API, or what the user has to correct. */
export function readEvent(input: EventInput) {
  const { title, description, startOn, endOn, allDay, repeat } = input;
  const { startTime, endTime } = input;
  const { frequency } = repeat;
  const recurrence = frequency === "none" ? null : { ...repeat, frequency };

  const errors: Partial<Record<"title" | "end" | "until", string>> = {};
  if (!title.trim()) errors.title = messages.errors.required;
  if (
    endOn < startOn ||
    (!allDay && endOn === startOn && endTime < startTime)
  ) {
    errors.end = messages.events.endBeforeStart;
  }
  if (recurrence?.until && recurrence.until < startOn) {
    errors.until = messages.events.untilBeforeStart;
  }
  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors,
    body: {
      title,
      description,
      startOn,
      endOn,
      time: allDay ? null : { start: startTime, end: endTime, zone: TIME_ZONE },
      recurrence,
      reminders: allDay ? input.allDayReminders : input.timedReminders,
    },
  };
}
