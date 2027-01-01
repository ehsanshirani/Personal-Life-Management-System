import { addDays, parseIsoDate, weekdayOf } from "../calendar/calendar-system";
import {
  daysInMonth,
  fromIsoDate,
  parseMonthKey,
  shiftMonth,
  toIsoDate,
  type IsoDate,
  type JalaliMonth,
} from "../calendar/jalali";
import messages from "../messages/fa.json";
import { isCounter } from "./amount";
import { readDay, readInteger, type NumberRead } from "./numbers";
import {
  follower,
  isSuffix,
  matchAny,
  normalize,
  startWith,
  toPhrases,
  wordSet,
  type Span,
  type Token,
} from "./tokens";

const words = messages.capture.words;

const toOffsets = (values: Record<string, number>) =>
  Object.entries(values).map(([word, offset]) => ({
    phrases: toPhrases([word]),
    offset,
  }));
// Nights first: "tomorrow night" also starts with "tomorrow".
const days = [
  ...toOffsets(words.nights).map((item) => ({ ...item, night: true })),
  ...toOffsets(words.days).map((item) => ({ ...item, night: false })),
];
const weekdays = words.weekdays.map((name) => toPhrases([name]));
const months = messages.calendar.months.map((name) => toPhrases([name]));
const monthEnd = toPhrases(words.monthEnd);
const nextWords = wordSet(words.next);
const lastWords = wordSet(words.last);
const beforeDate = wordSet(words.beforeDate);
const beforeOrdinal = wordSet(words.beforeOrdinal);
const DAY = normalize(words.day);
const WEEK = normalize(words.week);
const MONTH = normalize(words.month);
const YEAR = normalize(words.year);
const LAST_YEAR = normalize(words.lastYear);
const FROM = normalize(words.from);
const UNTIL = normalize(words.until);
const EVERY = normalize(words.every);

/** About ten years. More is not a plan but another kind of number. */
const MAX_COUNT = 3660;
/** Leap years are at most five years apart. */
const YEARS_TO_SEARCH = 6;
/** The smallest day that is a date at the start: "first" is often "at first". */
const FIRST_CLEAR_DAY = 4;

export interface FoundDate extends Span {
  date: IsoDate;
  /** It names a night, which no other field of a task holds. */
  night: boolean;
  /** Written out dates come before relative ones, and weekdays come last. */
  rank: 0 | 1 | 2;
}

type Read = Omit<FoundDate, "from" | "night"> & { night?: boolean };

const isDay = (month: JalaliMonth, day: number) =>
  day >= 1 && day <= daysInMonth(month);

/** The nearest month of these with that day, on the right side of today. */
function nearest(
  candidates: JalaliMonth[],
  day: number,
  today: IsoDate,
  past: boolean,
): IsoDate | null {
  for (const month of candidates) {
    if (!isDay(month, day)) continue;
    const date = toIsoDate({ ...month, day });
    if (past ? date <= today : date >= today) return date;
  }
  return null;
}

const steps = (count: number, past: boolean) =>
  Array.from({ length: count }, (_, index) => (past ? -index : index));

function dayOfMonth(
  month: number,
  day: number,
  year: number | null,
  today: IsoDate,
  past: boolean,
): IsoDate | null {
  if (month < 1 || month > 12) return null;
  if (year !== null) {
    return isDay({ year, month }, day) ? toIsoDate({ year, month, day }) : null;
  }
  const current = fromIsoDate(today).year;
  const candidates = steps(YEARS_TO_SEARCH, past).map((step) => ({
    year: current + step,
    month,
  }));
  return nearest(candidates, day, today, past);
}

/** "1405/11/10", "1405-11-10", "2027-01-30", or "11/10". */
function readNumeric(
  tokens: Token[],
  from: number,
  today: IsoDate,
  past: boolean,
): Read | null {
  const { text } = tokens[from];
  const to = from + 1;
  const full = /^(\d{4})([/-])(\d{1,2})\2(\d{1,2})$/.exec(text);
  if (full) {
    const [year, month, day] = [full[1], full[3], full[4]];
    const iso = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    const date = parseMonthKey(iso.slice(0, 7))
      ? dayOfMonth(Number(month), Number(day), Number(year), today, past)
      : parseIsoDate(iso);
    return date === null ? null : { date, to, rank: 2 };
  }
  const short = /^(\d{1,2})\/(\d{1,2})$/.exec(text);
  if (!short || isCounter(follower(tokens, to))) return null;
  const date = dayOfMonth(
    Number(short[1]),
    Number(short[2]),
    null,
    today,
    past,
  );
  return date === null ? null : { date, to, rank: 2 };
}

/** "10 Bahman", "the tenth of Bahman 1405", or only "the 10th". */
function readNamed(
  tokens: Token[],
  from: number,
  today: IsoDate,
  past: boolean,
): Read | null {
  const yearBefore = readYear(tokens, from, today);
  const at = yearBefore?.to ?? from;
  const day = readDay(tokens, at);
  if (!day) return null;
  // "From 10 until 15 Bahman" is not one day.
  const isRange =
    tokens[from - 1]?.text === UNTIL && readInteger(tokens, from - 2);
  if (isRange) return null;

  const month = months.findIndex(
    (name) => follower(tokens, day.to) && matchAny(tokens, day.to, name),
  );
  if (month === -1) {
    return yearBefore ? null : readOrdinal(tokens, from, day, today, past);
  }

  let to = matchAny(tokens, day.to, months[month])!;
  if (follower(tokens, to) === MONTH) to++;
  const yearAfter = follower(tokens, to) ? readYear(tokens, to, today) : null;
  if (yearAfter) ({ to } = yearAfter);
  const year = (yearAfter ?? yearBefore)?.value ?? null;
  const date = dayOfMonth(month + 1, day.value, year, today, past);
  return date === null ? null : { date, to, rank: 2 };
}

/** "1405", "the year 1405", "next year", or "last year". */
function readYear(
  tokens: Token[],
  from: number,
  today: IsoDate,
): NumberRead | null {
  const at = tokens[from].text === YEAR ? from + 1 : from;
  const text =
    tokens[at] && (at === from ? tokens[at].text : follower(tokens, at));
  if (text && /^1[34]\d\d$/.test(text))
    return { value: Number(text), to: at + 1 };
  const current = fromIsoDate(today).year;
  if (text === LAST_YEAR) return { value: current - 1, to: at + 1 };
  const side = at === from ? null : readSide(tokens, at);
  return side === null ? null : { value: current + side, to: at + 1 };
}

function readOrdinal(
  tokens: Token[],
  from: number,
  day: NonNullable<ReturnType<typeof readDay>>,
  today: IsoDate,
  past: boolean,
): Read | null {
  if (!day.ordinal) return null;
  const hasMonth = follower(tokens, day.to) === MONTH;
  // "The third floor" is not a day.
  const isClear =
    hasMonth ||
    beforeOrdinal.has(tokens[from - 1]?.text) ||
    (from === 0 && day.value >= FIRST_CLEAR_DAY);
  if (!isClear) return null;
  const current = fromIsoDate(today);
  const to = hasMonth ? day.to + 1 : day.to;
  const side = hasMonth ? readSide(tokens, to) : null;
  if (side !== null) {
    const month = shiftMonth(current, side);
    return isDay(month, day.value)
      ? { date: toIsoDate({ ...month, day: day.value }), to: to + 1, rank: 2 }
      : null;
  }
  const candidates = steps(YEARS_TO_SEARCH, past).map((step) =>
    shiftMonth(current, step),
  );
  const date = nearest(candidates, day.value, today, past);
  return date === null ? null : { date, to, rank: 2 };
}

/** "Next" is 1 and "last" is -1, but not in "after the meeting". */
function readSide(tokens: Token[], at: number): number | null {
  const word = follower(tokens, at) ?? "";
  if (follower(tokens, at + 1) === FROM) return null;
  return nextWords.has(word) ? 1 : lastWords.has(word) ? -1 : null;
}

/** The token after a word, which can have an ending of its own. */
const skipWord = (tokens: Token[], at: number) =>
  isSuffix(tokens[at + 1]) ? at + 2 : at + 1;

/** "In 3 days", "two weeks ago", "next week", or "next month". */
function readDistance(
  tokens: Token[],
  from: number,
  today: IsoDate,
): Read | null {
  const count = readInteger(tokens, from);
  const at = count?.to ?? from;
  const unit = count ? follower(tokens, at) : tokens[at].text;
  if (unit !== DAY && unit !== WEEK && unit !== MONTH) return null;
  const sideAt = skipWord(tokens, at);
  const side = readSide(tokens, sideAt);
  // "The next day" is the day after something else.
  if (side === null || (!count && unit === DAY)) return null;
  const value = count?.value ?? 1;
  if (value > MAX_COUNT) return null;

  const to = sideAt + 1;
  if (unit === MONTH) {
    const current = fromIsoDate(today);
    const month = shiftMonth(current, side * value);
    const day = Math.min(current.day, daysInMonth(month));
    return { date: toIsoDate({ ...month, day }), to, rank: 1 };
  }
  const length = unit === WEEK ? 7 : 1;
  return { date: addDays(today, side * value * length), to, rank: 1 };
}

function readWeekday(
  tokens: Token[],
  from: number,
  today: IsoDate,
  past: boolean,
): Read | null {
  if (tokens[from - 1]?.text === EVERY) return null;
  // "Next week Saturday" and "Saturday next week" are the same day.
  const weekBefore = readWeek(tokens, from);
  const at = weekBefore?.to ?? from;
  const weekday = weekdays.findIndex((name) => matchAny(tokens, at, name));
  if (weekday === -1) return null;
  let to = matchAny(tokens, at, weekdays[weekday])!;
  const weekAfter = follower(tokens, to) ? readWeek(tokens, to) : null;
  const week = weekBefore ?? weekAfter;
  if (week) {
    if (!weekBefore) to = week.to;
    const firstDay = addDays(today, -weekdayOf(today));
    return { date: addDays(firstDay, week.side * 7 + weekday), to, rank: 0 };
  }

  const side = readSide(tokens, to);
  if (side !== null) to++;
  const ahead = (weekday - weekdayOf(today) + 7) % 7;
  if (side === -1) return { date: addDays(today, ahead - 7), to, rank: 0 };
  if (past && side === null) {
    return { date: addDays(today, ahead === 0 ? 0 : ahead - 7), to, rank: 0 };
  }
  // Nobody calls today by its name.
  return { date: addDays(today, ahead || 7), to, rank: 0 };
}

function readWeek(tokens: Token[], from: number) {
  if (tokens[from]?.text !== WEEK) return null;
  const at = skipWord(tokens, from);
  const side = readSide(tokens, at);
  return side === null ? null : { side, to: at + 1 };
}

function readDate(
  tokens: Token[],
  from: number,
  today: IsoDate,
  past: boolean,
): Read | null {
  for (const { phrases, offset, night } of days) {
    const to = matchAny(tokens, from, phrases);
    if (to !== null) {
      return { date: addDays(today, offset), to, rank: 1, night };
    }
  }
  const end = matchAny(tokens, from, monthEnd);
  if (end !== null) {
    const side = readSide(tokens, end);
    const month = shiftMonth(fromIsoDate(today), side ?? 0);
    const date = toIsoDate({ ...month, day: daysInMonth(month) });
    return { date, to: side === null ? end : end + 1, rank: 1 };
  }
  return (
    readNumeric(tokens, from, today, past) ??
    readNamed(tokens, from, today, past) ??
    readWeekday(tokens, from, today, past) ??
    readDistance(tokens, from, today)
  );
}

/**
 * The day of the sentence. Spending is recorded afterwards, so with `past` a day
 * without a year is the last such day, and otherwise the next one.
 */
export function findDate(
  tokens: Token[],
  today: IsoDate,
  past: boolean,
  taken: Span | null,
): (FoundDate & { also: Span | null }) | null {
  const found: FoundDate[] = [];
  for (let index = 0; index < tokens.length; index++) {
    if (taken && index >= taken.from && index < taken.to) continue;
    const read = readDate(tokens, index, today, past);
    if (!read || (taken && index < taken.from && read.to > taken.from)) {
      continue;
    }
    const from = startWith(tokens, index, beforeDate);
    found.push({ night: false, ...read, from });
    index = read.to - 1;
  }

  const fits = ({ date }: FoundDate) => (past ? date <= today : date >= today);
  // The sort is stable: of equal ones, the first in the sentence counts.
  const [best] = [...found].sort(
    (a, b) => Number(fits(b)) - Number(fits(a)) || b.rank - a.rank,
  );
  if (!best) return null;
  // "Saturday, 10 Bahman" names the same day twice.
  const also = found.find(
    (item) =>
      item !== best &&
      item.rank === 0 &&
      (item.to === best.from || best.to === item.from) &&
      weekdayOf(item.date) === weekdayOf(best.date),
  );
  return { ...best, also: also ?? null };
}
