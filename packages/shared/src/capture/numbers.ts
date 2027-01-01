import messages from "../messages/fa.json";
import { follower, matchAny, normalize, toPhrases, type Token } from "./tokens";

const words = messages.capture.words;

export const AND = normalize(words.and);
export const HALF = normalize(words.half);

const toMap = (values: Record<string, number>) =>
  new Map(Object.entries(values).map(([word, n]) => [normalize(word), n]));
const numbers = toMap(words.numbers);
const ordinals = Object.entries(words.ordinals).map(([word, value]) => ({
  phrases: toPhrases([word]),
  value,
}));
const ordinalEndings = new Set(words.ordinalEndings.map(normalize));

export interface NumberRead {
  value: number;
  /** The token after the number. */
  to: number;
}

/** What may still be added with "and": 120 and 5, but not 2 and 3. */
const room = (value: number) => (value >= 100 ? 100 : value >= 20 ? 10 : 0);

/** A number below one thousand in words. */
export function readWords(tokens: Token[], from: number): NumberRead | null {
  let last = numbers.get(tokens[from]?.text);
  if (last === undefined) return null;
  let value = last;
  let to = from + 1;
  while (follower(tokens, to) === AND) {
    const next = numbers.get(follower(tokens, to + 1) ?? "");
    if (next === undefined || next >= room(last)) break;
    value += next;
    last = next;
    to += 2;
  }
  return { value, to };
}

/** A whole number in digits or words. */
export function readInteger(tokens: Token[], from: number): NumberRead | null {
  const text = tokens[from]?.text;
  return text && /^\d{1,4}$/.test(text)
    ? { value: Number(text), to: from + 1 }
    : readWords(tokens, from);
}

function readOrdinalWord(tokens: Token[], from: number): NumberRead | null {
  for (const { phrases, value } of ordinals) {
    const to = matchAny(tokens, from, phrases);
    if (to !== null) return { value, to };
  }
  return null;
}

/** A day of a month: "10", "ten", "10th", "tenth", or "twenty-fifth". */
export function readDay(
  tokens: Token[],
  from: number,
): (NumberRead & { ordinal: boolean }) | null {
  const ordinal = readOrdinalWord(tokens, from);
  if (ordinal) return { ...ordinal, ordinal: true };

  const number = readInteger(tokens, from);
  if (!number) return null;
  const { value, to } = number;
  if (ordinalEndings.has(follower(tokens, to) ?? "")) {
    return { value, to: to + 1, ordinal: true };
  }
  const last = follower(tokens, to) === AND && readOrdinalWord(tokens, to + 1);
  return last && last.value < room(value)
    ? { value: value + last.value, to: last.to, ordinal: true }
    : { value, to, ordinal: false };
}
