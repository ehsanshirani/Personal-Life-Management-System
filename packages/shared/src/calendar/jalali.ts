import {
  isValidJalaaliDate,
  jalaaliMonthLength,
  toGregorian,
  toJalaali,
} from "jalaali-js";
import messages from "../messages/fa.json";
import { toPersianDigits } from "../digits";

/** A Gregorian calendar date without a time zone, as the API stores it: YYYY-MM-DD. */
export type IsoDate = string;

export interface JalaliDate {
  year: number;
  month: number;
  day: number;
}

export type JalaliMonth = Omit<JalaliDate, "day">;

export const TIME_ZONE = "Asia/Tehran";

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

export function fromIsoDate(date: IsoDate): JalaliDate {
  const [year, month, day] = date.split("-").map(Number);
  const { jy, jm, jd } = toJalaali(year, month, day);
  return { year: jy, month: jm, day: jd };
}

export function toIsoDate({ year, month, day }: JalaliDate): IsoDate {
  const { gy, gm, gd } = toGregorian(year, month, day);
  return `${pad(gy, 4)}-${pad(gm)}-${pad(gd)}`;
}

export function daysInMonth({ year, month }: JalaliMonth): number {
  return jalaaliMonthLength(year, month);
}

export function monthRange(month: JalaliMonth): { from: IsoDate; to: IsoDate } {
  return {
    from: toIsoDate({ ...month, day: 1 }),
    to: toIsoDate({ ...month, day: daysInMonth(month) }),
  };
}

export function shiftMonth(
  { year, month }: JalaliMonth,
  offset: number,
): JalaliMonth {
  const index = year * 12 + (month - 1) + offset;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** URL form of a month, such as 1405-10. */
export function monthKey({ year, month }: JalaliMonth): string {
  return `${year}-${pad(month)}`;
}

export function parseMonthKey(key: string | undefined): JalaliMonth | null {
  const match = /^(\d{4})-(\d{2})$/.exec(key ?? "");
  if (!match) return null;
  const month = { year: Number(match[1]), month: Number(match[2]) };
  return month.year >= 1300 &&
    month.year < 1500 &&
    isValidJalaaliDate(month.year, month.month, 1)
    ? month
    : null;
}

const dateParts = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function today(now = new Date()): IsoDate {
  // The order and separators of a locale differ between browsers and phones.
  const parts = new Map(
    dateParts.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  return `${parts.get("year")}-${parts.get("month")}-${parts.get("day")}`;
}

export function formatMonth({ year, month }: JalaliMonth): string {
  return `${messages.calendar.months[month - 1]} ${toPersianDigits(year)}`;
}

export function formatDate(date: IsoDate): string {
  const jalali = fromIsoDate(date);
  return `${toPersianDigits(jalali.day)} ${formatMonth(jalali)}`;
}
