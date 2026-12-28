import { jalaaliMonthLength, toGregorian, toJalaali } from 'jalaali-js';

/** A Gregorian calendar date without a time zone: YYYY-MM-DD. Sorts as text. */
export type IsoDate = string;
export type CalendarSystem = 'jalali' | 'gregorian';

const DAY = 86_400_000;

const toDays = (date: IsoDate) => Date.parse(`${date}T00:00:00Z`) / DAY;
const fromDays = (days: number): IsoDate =>
  new Date(days * DAY).toISOString().slice(0, 10);

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromDays(toDays(date) + days);
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  return toDays(to) - toDays(from);
}

/**
 * The same day of the month, counted in the given calendar. A day that the
 * target month does not have becomes its last day.
 */
export function addMonths(
  date: IsoDate,
  months: number,
  calendar: CalendarSystem,
): IsoDate {
  const [gy, gm, gd] = date.split('-').map(Number);

  if (calendar === 'gregorian') {
    const lastDay = new Date(Date.UTC(gy, gm + months, 0)).getUTCDate();
    const time = Date.UTC(gy, gm - 1 + months, Math.min(gd, lastDay));
    return fromDays(time / DAY);
  }

  const { jy, jm, jd } = toJalaali(gy, gm, gd);
  const index = jy * 12 + (jm - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  const day = Math.min(jd, jalaaliMonthLength(year, month));
  const result = toGregorian(year, month, day);
  return fromDays(Date.UTC(result.gy, result.gm - 1, result.gd) / DAY);
}

/** Whole months in the given calendar, oldest first. The last one contains the date. */
export function monthsUntil(
  date: IsoDate,
  count: number,
  calendar: CalendarSystem,
): { from: IsoDate; to: IsoDate }[] {
  const [gy, gm, gd] = date.split('-').map(Number);
  const day = calendar === 'gregorian' ? gd : toJalaali(gy, gm, gd).jd;
  const lastStart = addDays(date, 1 - day);
  return Array.from({ length: count }, (_, index) => {
    const from = addMonths(lastStart, index - count + 1, calendar);
    return { from, to: addDays(addMonths(from, 1, calendar), -1) };
  });
}
