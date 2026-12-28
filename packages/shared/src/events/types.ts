import {
  addDays,
  weekdayOf,
  type CalendarSystem,
} from "../calendar/calendar-system";
import { formatDate, type IsoDate } from "../calendar/jalali";
import messages from "../messages/fa.json";
import { toPersianDigits } from "../digits";

export const FREQUENCIES = ["daily", "weekly", "monthly", "yearly"] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export interface Recurrence {
  frequency: Frequency;
  interval: number;
  calendar: CalendarSystem;
  until: IsoDate | null;
}

export interface PersonalEvent {
  id: string;
  title: string;
  description: string;
  startOn: IsoDate;
  endOn: IsoDate;
  /** What the clock shows in the zone of the event. Null for all-day events. */
  time: { start: string; end: string; zone: string } | null;
  recurrence: Recurrence | null;
  /** Minutes before the start. */
  reminders: number[];
}

/** One time that an event happens, in the time zone of the user. */
export interface Occurrence {
  eventId: string;
  startOn: IsoDate;
  endOn: IsoDate;
  startTime: string | null;
  endTime: string | null;
}

export interface EventRange {
  events: PersonalEvent[];
  occurrences: Occurrence[];
}

const t = messages.events;

export function isOnDay(occurrence: Occurrence, day: IsoDate): boolean {
  return occurrence.startOn <= day && occurrence.endOn >= day;
}

export function formatTime(occurrence: Omit<Occurrence, "eventId">): string {
  const { startOn, endOn, startTime, endTime } = occurrence;
  const sameDay = startOn === endOn;
  if (!startTime || !endTime) {
    return sameDay
      ? t.allDay
      : `${formatDate(startOn)} ${t.to} ${formatDate(endOn)}`;
  }
  const [start, end] = [startTime, endTime].map(toPersianDigits);
  if (sameDay) return start === end ? start : `${start} ${t.to} ${end}`;
  return `${formatDate(startOn)} ${start} ${t.to} ${formatDate(endOn)} ${end}`;
}

export function formatRecurrence(recurrence: Recurrence): string {
  const { frequency, interval, calendar, until } = recurrence;
  const unit = t.units[frequency];
  const parts = [
    interval === 1
      ? `${t.every} ${unit}`
      : `${t.every} ${toPersianDigits(interval)} ${unit}`,
  ];
  if (calendar === "gregorian" && isCalendarDependent(frequency)) {
    parts.push(messages.calendar.systems.gregorian);
  }
  if (until) parts.push(`${t.until} ${formatDate(until)}`);
  return parts.join(" · ");
}

/** Days and weeks are the same in every calendar, months and years are not. */
export function isCalendarDependent(frequency: Frequency): boolean {
  return frequency === "monthly" || frequency === "yearly";
}

/** The first day in the range on which the event is visible. */
export function visibleDay(occurrence: Occurrence, from: IsoDate): IsoDate {
  return occurrence.startOn < from ? from : occurrence.startOn;
}

/** "Today", "tomorrow", or the weekday with the date. */
export function formatDay(day: IsoDate, today: IsoDate): string {
  if (day === today) return messages.calendar.today;
  if (day === addDays(today, 1)) return messages.calendar.tomorrow;
  return `${messages.calendar.weekdays[weekdayOf(day)]} ${formatDate(day)}`;
}
