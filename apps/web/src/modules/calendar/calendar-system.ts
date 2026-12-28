import messages from "@/messages/fa.json";
import { toPersianDigits } from "@/shared/digits";
import {
  fromIsoDate as jalaliFromIsoDate,
  parseMonthKey as parseJalaliMonthKey,
  shiftMonth,
  toIsoDate as jalaliToIsoDate,
  type IsoDate,
  type JalaliDate,
  type JalaliMonth,
} from "./jalali";

/** The same shape in both calendars: a year, a month from 1 to 12, and a day. */
export type CalendarDate = JalaliDate;
export type CalendarMonth = JalaliMonth;

export const CALENDAR_SYSTEMS = ["jalali", "gregorian"] as const;
export type CalendarSystem = (typeof CALENDAR_SYSTEMS)[number];

const DAY = 86_400_000;
const FIRST_GREGORIAN_YEAR = 1922;
const LAST_GREGORIAN_YEAR = 2120;

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  return (Date.parse(to) - Date.parse(from)) / DAY;
}

/** 0 is Saturday, the first day of the week in Iran. */
export function weekdayOf(date: IsoDate): number {
  return (new Date(date).getUTCDay() + 1) % 7;
}

export function fromIsoDate(
  date: IsoDate,
  system: CalendarSystem,
): CalendarDate {
  if (system === "jalali") return jalaliFromIsoDate(date);
  const [year, month, day] = date.split("-").map(Number);
  return { year, month, day };
}

function firstDayOf(month: CalendarMonth, system: CalendarSystem): IsoDate {
  return system === "jalali"
    ? jalaliToIsoDate({ ...month, day: 1 })
    : `${pad(month.year, 4)}-${pad(month.month)}-01`;
}

/** Every day of the weeks that the month touches, from Saturday to Friday. */
export function monthGrid(
  month: CalendarMonth,
  system: CalendarSystem,
): IsoDate[] {
  const first = firstDayOf(month, system);
  const last = addDays(firstDayOf(shiftMonth(month, 1), system), -1);
  const start = addDays(first, -weekdayOf(first));
  const end = addDays(last, 6 - weekdayOf(last));
  return Array.from({ length: daysBetween(start, end) + 1 }, (_, index) =>
    addDays(start, index),
  );
}

/** Reads a date from a URL. Null when it is not a day of a supported year. */
export function parseIsoDate(value: string | undefined): IsoDate | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(value);
  // An impossible day, such as 30 February, does not come back unchanged.
  const isReal =
    !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
  const { year } = fromIsoDate(value, "gregorian");
  return isReal && year >= FIRST_GREGORIAN_YEAR && year <= LAST_GREGORIAN_YEAR
    ? value
    : null;
}

export function parseMonthKey(
  key: string | undefined,
  system: CalendarSystem,
): CalendarMonth | null {
  if (system === "jalali") return parseJalaliMonthKey(key);
  const match = /^(\d{4})-(\d{2})$/.exec(key ?? "");
  if (!match) return null;
  const month = { year: Number(match[1]), month: Number(match[2]) };
  return month.year >= FIRST_GREGORIAN_YEAR &&
    month.year <= LAST_GREGORIAN_YEAR &&
    month.month >= 1 &&
    month.month <= 12
    ? month
    : null;
}

export function formatMonth(
  { year, month }: CalendarMonth,
  system: CalendarSystem,
): string {
  const names = {
    jalali: messages.calendar.months,
    gregorian: messages.calendar.gregorianMonths,
  };
  return `${names[system][month - 1]} ${toPersianDigits(year)}`;
}

export function formatDate(date: IsoDate, system: CalendarSystem): string {
  const parts = fromIsoDate(date, system);
  return `${toPersianDigits(parts.day)} ${formatMonth(parts, system)}`;
}
