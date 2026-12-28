import messages from "../messages/fa.json";
import { formatDate, TIME_ZONE, today, type IsoDate } from "../calendar/jalali";
import { toPersianDigits } from "../digits";
import { formatTime } from "../events/types";

export interface Reminder {
  id: string;
  minutesBefore: number;
  /** The instant of this reminder, which also identifies it for dismissal. */
  remindAt: string;
  source: { type: "event" | "task" | "planned"; id: string; title: string };
  startOn: IsoDate;
  endOn: IsoDate;
  startTime: string | null;
  endTime: string | null;
}

export interface ReminderList {
  due: Reminder[];
  upcoming: Reminder[];
}

const HOUR = 60;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const AT_NINE = -9 * HOUR;

/** Minutes before the start of a timed event. */
export const TIMED_REMINDERS = [0, 10, 30, HOUR, DAY, WEEK];

/** The same for all-day events and tasks, which start at 00:00. */
export const ALL_DAY_REMINDERS = [
  AT_NINE,
  DAY + AT_NINE,
  3 * DAY + AT_NINE,
  WEEK + AT_NINE,
];

const t = messages.reminders;

export function formatOffset(minutesBefore: number, allDay: boolean): string {
  if (!allDay) {
    return minutesBefore === 0
      ? t.atStart
      : `${duration(minutesBefore)} ${t.before}`;
  }
  const days = Math.max(0, Math.ceil(minutesBefore / DAY));
  const minutes = days * DAY - minutesBefore;
  const clock = [Math.floor(minutes / HOUR), minutes % HOUR]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
  const day = days === 0 ? t.sameDay : `${duration(days * DAY)} ${t.before}`;
  return `${day}${t.at} ${toPersianDigits(clock)}`;
}

function duration(minutes: number): string {
  const [size, unit] =
    [
      [WEEK, t.units.week] as const,
      [DAY, t.units.day] as const,
      [HOUR, t.units.hour] as const,
    ].find(([size]) => minutes % size === 0) ?? ([1, t.units.minute] as const);
  return `${toPersianDigits(minutes / size)} ${unit}`;
}

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

export function formatInstant(instant: string): string {
  const time = new Date(instant);
  return `${formatDate(today(time))}${t.at} ${toPersianDigits(clock.format(time))}`;
}

/** When the source of the reminder starts. */
export function formatReminderDetails(reminder: Reminder): string {
  const { source, startOn, endOn } = reminder;
  if (source.type === "task") return `${t.taskDue}: ${formatDate(startOn)}`;
  if (source.type === "planned") {
    return `${t.plannedDue}: ${formatDate(startOn)}`;
  }
  const time = formatTime(reminder);
  // An event over several days has its dates in the time text.
  return startOn === endOn ? `${formatDate(startOn)} \u00b7 ${time}` : time;
}

/** The change that removes a due reminder. */
export function dismissReminder(reminder: Reminder) {
  return {
    method: "POST" as const,
    path: `/reminders/${reminder.id}/dismiss`,
    body: { through: reminder.remindAt },
  };
}
