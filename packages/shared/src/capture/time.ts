import messages from "../messages/fa.json";
import { isCounter } from "./amount";
import { AND, HALF, readInteger, type NumberRead } from "./numbers";
import {
  follower,
  matchAny,
  normalize,
  startWith,
  toPhrases,
  wordSet,
  type Span,
  type Token,
} from "./tokens";

const words = messages.capture.words;

export type DayPart = keyof typeof words.parts;

const parts = (Object.keys(words.parts) as DayPart[]).map((part) => ({
  part,
  phrases: toPhrases(words.parts[part]),
}));
const beforeTime = wordSet(words.beforeTime);
const HOUR = normalize(words.hour);
const MINUTE = normalize(words.minute);
const QUARTER = normalize(words.quarter);
const TO = normalize(words.to);
const UNTIL = normalize(words.until);

/** Suggested when only the part of the day is named. */
const PART_TIMES: Record<DayPart, string> = {
  morning: "09:00",
  noon: "12:00",
  afternoon: "17:00",
  night: "20:00",
  midnight: "00:00",
};
/** "2 nights" is a stay. "At 2" in the night needs the word "hour". */
const FIRST_EVENING_HOUR = 7;
/** "Hour 18 and 30" is 18:30, but "at 5 and 2 friends" is not 5:02. */
const FIRST_BARE_MINUTE = 10;

export interface FoundPart extends Span {
  part: DayPart;
}

export interface FoundTime extends Span {
  time: string;
  /** After midnight of the named night, which is the next day. */
  nextDay: boolean;
}

const pad = (value: number) => String(value).padStart(2, "0");

function readDayPart(tokens: Token[], from: number): FoundPart | null {
  for (const { part, phrases } of parts) {
    const to = follower(tokens, from) ? matchAny(tokens, from, phrases) : null;
    if (to !== null) return { part, from, to };
  }
  return null;
}

/** The part of the day next to one of the spans, or also one that ends the sentence. */
export function findDayPart(
  tokens: Token[],
  beside: (Span | null)[],
  atEnd: boolean,
): FoundPart | null {
  for (let index = 0; index < tokens.length; index++) {
    const found = readDayPart(tokens, index);
    if (!found) continue;
    const isBeside = beside.some(
      (span) => span && (span.to === found.from || span.from === found.to),
    );
    if (isBeside || (atEnd && found.to === tokens.length)) return found;
    index = found.to - 1;
  }
  return null;
}

interface Clock {
  hour: number;
  minute: number;
  to: number;
  /** As on a digital clock: 05:30 or 17:30. */
  exact: boolean;
  /** Said with minutes, so that it is a time without other words. */
  clear: boolean;
}

function readMinutes(
  tokens: Token[],
  at: number,
  hasHourWord = false,
): NumberRead | null {
  const word = follower(tokens, at);
  if (word === HALF) return { value: 30, to: at + 1 };
  if (word === QUARTER) return { value: 15, to: at + 1 };
  const number = word ? readInteger(tokens, at) : null;
  if (!number || number.value >= 60) return null;
  const after = follower(tokens, number.to);
  if (after === MINUTE) return { value: number.value, to: number.to + 1 };
  return hasHourWord && number.value >= FIRST_BARE_MINUTE && !isCounter(after)
    ? number
    : null;
}

/** "A quarter to six" and "10 minutes to 6". */
function readBefore(tokens: Token[], from: number): Clock | null {
  const one = readInteger(tokens, from);
  const at =
    one?.value === 1 && follower(tokens, one.to) === QUARTER ? one.to : from;
  const minutes = readMinutes(tokens, at);
  if (!minutes || follower(tokens, minutes.to) !== TO) return null;
  const hour = follower(tokens, minutes.to + 1)
    ? readInteger(tokens, minutes.to + 1)
    : null;
  if (!hour || hour.value < 1 || hour.value > 12 || minutes.value === 0) {
    return null;
  }
  return {
    hour: hour.value === 1 ? 12 : hour.value - 1,
    minute: 60 - minutes.value,
    to: hour.to,
    exact: false,
    clear: true,
  };
}

function readClock(
  tokens: Token[],
  from: number,
  hasHourWord: boolean,
): Clock | null {
  const text = tokens[from]?.text;
  if (!text) return null;
  const digital = /^(\d{1,2})([:.])(\d{2})$/.exec(text);
  if (digital && (digital[2] === ":" || hasHourWord)) {
    const [hour, minute] = [Number(digital[1]), Number(digital[3])];
    return hour < 24 && minute < 60
      ? {
          hour,
          minute,
          to: from + 1,
          exact: digital[1].startsWith("0"),
          clear: true,
        }
      : null;
  }
  const before = readBefore(tokens, from);
  if (before) return before;
  const number = readInteger(tokens, from);
  if (!number || number.value > 23) return null;
  const minutes =
    follower(tokens, number.to) === AND
      ? readMinutes(tokens, number.to + 1, hasHourWord)
      : null;
  return {
    hour: number.value,
    minute: minutes?.value ?? 0,
    to: minutes?.to ?? number.to,
    exact: false,
    clear: minutes !== null,
  };
}

/** The end of "5 to 7 in the evening", whose part of the day is also of the 5. */
function readRangeEnd(tokens: Token[], at: number) {
  if (follower(tokens, at) !== UNTIL) return null;
  const hasHourWord = follower(tokens, at + 1) === HOUR;
  const clockAt = hasHourWord ? at + 2 : at + 1;
  const end = follower(tokens, clockAt)
    ? readClock(tokens, clockAt, hasHourWord)
    : null;
  const found = end && readDayPart(tokens, end.to);
  return found && { hour: end.hour, part: found.part };
}

function toTime({ hour, minute, exact }: Clock, part: DayPart | undefined) {
  const isNight = part === "night" || part === "midnight";
  let hour24 = hour;
  if (hour >= 1 && hour <= 12 && !exact) {
    if (part === "morning") hour24 = hour % 12;
    else if (isNight) hour24 = hour === 12 || hour < 5 ? hour % 12 : hour + 12;
    else if (part === "afternoon") hour24 = (hour % 12) + 12;
    else if (part === "noon") hour24 = hour < 10 ? hour + 12 : hour;
    // Nobody has to say that an appointment at 5 is not before dawn.
    else hour24 = hour < 7 ? hour + 12 : hour;
  }
  return {
    time: `${pad(hour24)}:${pad(minute)}`,
    nextDay: isNight && hour24 < 5,
  };
}

/**
 * The first time with an hour. An hour without a part of the day is in the
 * evening when that is when the thing is, such as a dinner.
 */
export function findTime(
  tokens: Token[],
  taken: (Span | null)[],
  nightNamed: boolean,
  isEvening: boolean,
): FoundTime | null {
  for (let index = 0; index < tokens.length; index++) {
    if (taken.some((s) => s && index >= s.from && index < s.to)) continue;
    const hasHourWord = tokens[index].text === HOUR;
    const at = hasHourWord ? index + 1 : index;
    if (taken.some((s) => s && at >= s.from && at < s.to)) continue;
    const clock = readClock(tokens, at, hasHourWord);
    if (!clock) continue;

    const after = readDayPart(tokens, clock.to);
    const rangeEnd = readRangeEnd(tokens, clock.to);
    const said = after ?? rangeEnd;
    const isStay =
      said?.part === "night" && clock.hour < FIRST_EVENING_HOUR && !clock.clear;
    // "One evening" is some evening.
    const isArticle = clock.hour === 1 && !/^\d/.test(tokens[at].text);
    const isTime =
      hasHourWord ||
      (clock.clear && !isCounter(follower(tokens, clock.to))) ||
      (said !== null && !isStay && !isArticle);
    if (!isTime) continue;

    const from = startWith(tokens, index, beforeTime);
    const span = { from, to: after?.to ?? clock.to };
    const isLate =
      isEvening && clock.hour >= FIRST_EVENING_HOUR && clock.hour < 12;
    const near = said ?? findDayPart(tokens, [span, ...taken], true);
    // "10 to 1 in the afternoon" starts before the afternoon.
    const isBefore =
      said === rangeEnd && rangeEnd && clock.hour % 12 > rangeEnd.hour;
    const part = isBefore
      ? undefined
      : (near?.part ?? (nightNamed || isLate ? "night" : undefined));
    return { ...span, ...toTime(clock, part) };
  }
  return null;
}

/** For "a party tomorrow evening". */
export const suggestTime = (part: DayPart) => ({
  time: PART_TIMES[part],
  nextDay: part === "midnight",
});
