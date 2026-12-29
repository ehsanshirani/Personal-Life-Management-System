import { toPersianDigits } from "../digits";
import messages from "../messages/fa.json";
import { daysBetween } from "./calendar-system";
import type { IsoDate, JalaliDate } from "./jalali";
import { IRAN } from "./occasions/iran";

export interface LunarDate extends JalaliDate {
  /** Computed, not from a published calendar, so it can differ by a day. */
  estimated: boolean;
}

const EPOCH = "1970-01-01";
const { firstYear, firstDay, publishedUntil, lengths } = IRAN.lunarMonths;

/** The first day of each published month, and of the one after the last. */
const publishedStarts = [daysBetween(EPOCH, firstDay)];
for (const length of lengths.flat()) {
  publishedStarts.push(publishedStarts[publishedStarts.length - 1] + length);
}

const SYNODIC_MONTH = 29.530588861;
/** New moons from the one of 6 January 2000 to the first published month. */
const FIRST_LUNATION = 111;

const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180);

/** The largest terms of Meeus, Astronomical Algorithms, chapter 49. */
function newMoon(lunation: number): number {
  const sun = 2.5534 + 29.1053567 * lunation;
  const moon = 201.5643 + 385.81693528 * lunation;
  const latitude = 160.7108 + 390.67050284 * lunation;
  return (
    10962.59766 +
    SYNODIC_MONTH * lunation -
    0.4072 * sin(moon) +
    0.17241 * sin(sun) +
    0.01608 * sin(2 * moon) +
    0.01039 * sin(2 * latitude)
  );
}

/** Around 18:00 in Tehran, as a part of a UTC day. */
const SUNSET = 14.5 / 24;
/** The age at which the new crescent can usually be seen. */
const VISIBLE_AGE = 18 / 24;

/** A month begins on the day after the evening on which its crescent is seen. */
export function estimatedMonthStart(index: number): number {
  const visible = newMoon(index + FIRST_LUNATION) + VISIBLE_AGE;
  return Math.ceil(visible - SUNSET) + 1;
}

const monthStart = (index: number) =>
  publishedStarts[index] ?? estimatedMonthStart(index);

/** The lunar calendar of Iran. Others can differ from it by a day. */
export function lunarDate(date: IsoDate): LunarDate {
  const day = daysBetween(EPOCH, date);
  // The average is at most one month away from the real one.
  let index = Math.floor((day - publishedStarts[0]) / SYNODIC_MONTH) + 1;
  while (monthStart(index) > day) index -= 1;
  return {
    year: firstYear + Math.floor(index / 12),
    month: (((index % 12) + 12) % 12) + 1,
    day: day - monthStart(index) + 1,
    estimated: date < firstDay || date > publishedUntil,
  };
}

export function formatLunarDate(date: IsoDate): string {
  const { year, month, day, estimated } = lunarDate(date);
  const name = messages.calendar.lunarMonths[month - 1];
  const text = `${toPersianDigits(day)} ${name} ${toPersianDigits(year)}`;
  return estimated ? `${text} (${messages.calendar.estimated})` : text;
}
