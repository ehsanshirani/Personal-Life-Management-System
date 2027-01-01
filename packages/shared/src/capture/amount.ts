import { parseAmount, toAmountInput } from "../finance/money";
import type { Currency } from "../finance/types";
import messages from "../messages/fa.json";
import { AND, HALF, readWords, type NumberRead } from "./numbers";
import {
  follower,
  normalize,
  startWith,
  wordSet,
  type Span,
  type Token,
} from "./tokens";

const words = messages.capture.words;

interface Unit {
  currency: Currency;
  /** Stored units in one of it. */
  minor: number;
}

const TOMAN: Unit = { currency: "IRR", minor: 10 };
const units = new Map<string, Unit>(
  (
    [
      [words.currencies.toman, TOMAN],
      [words.currencies.rial, { currency: "IRR", minor: 1 }],
      [words.currencies.dollar, { currency: "USD", minor: 100 }],
      [words.currencies.euro, { currency: "EUR", minor: 100 }],
    ] as const
  ).flatMap(([names, unit]) => names.map((name) => [normalize(name), unit])),
);
const scales = new Map(
  Object.entries(words.scales).map(([word, n]) => [normalize(word), n]),
);
const counters = wordSet(words.counters);
const beforeAmount = wordSet(words.beforeAmount);

const PLAIN = /^\d+(?:[.\u066b]\d+)?$/;
const GROUPED = /^\d{1,3}(?:[,\u066c\u060c]\d{3})+(?:[.\u066b]\d+)?$/;
/** "250.000" and "250/000" are thousands too, but not before a scale. */
const LOOSE_GROUPED = /^[1-9]\d{0,2}(?:[./]\d{3})+$/;
/** "1/5 million" and "1,5 million" are one and a half in Persian writing. */
const LOOSE_DECIMAL = /^\d+(?:[/,\u060c]\d{1,2}|\/\d{3})$/;

/** From this size a number can be an amount without a word that says so. */
const LARGE = 1000;
/** From here a number after "and" cannot be the day of a month. */
const FIRST_NOT_DAY = 32;

export const isCounter = (word: string | undefined) =>
  word !== undefined && counters.has(word);

export interface FoundAmount extends Span {
  minor: number;
  currency: Currency;
  /** "250 tomans" is said for 250 thousand, and "2 tomans" for 2 million too. */
  isShort: boolean;
}

function readNumeral(text: string, scaled: boolean): number | null {
  if (scaled && LOOSE_DECIMAL.test(text)) {
    return Number(text.replace(/[/,\u060c]/, "."));
  }
  if (!scaled && LOOSE_GROUPED.test(text)) {
    return Number(text.replace(/[./]/g, ""));
  }
  if (!PLAIN.test(text) && !GROUPED.test(text)) return null;
  return Number(text.replace(/[,\u066c\u060c]/g, "").replace("\u066b", "."));
}

const hasHalf = (tokens: Token[], at: number) =>
  follower(tokens, at) === AND && follower(tokens, at + 1) === HALF;

function readPlain(tokens: Token[], from: number): NumberRead | null {
  const { text } = tokens[from];
  if (text === HALF) return { value: 0.5, to: from + 1 };
  const inWords = readWords(tokens, from);
  if (inWords) return inWords;
  const value = readNumeral(text, scales.has(follower(tokens, from + 1) ?? ""));
  return value === null ? null : { value, to: from + 1 };
}

/** One number with its scale: "500 thousand", "two and a half million", "20". */
function readPart(tokens: Token[], from: number) {
  // One thousand is said without "one".
  const isThousand = scales.get(tokens[from].text) === 1000;
  const number = isThousand ? { value: 1, to: from } : readPlain(tokens, from);
  if (!number) return null;
  let { value, to } = number;
  if (!isThousand && hasHalf(tokens, to)) {
    value += 0.5;
    to += 2;
  }
  const scale = isThousand
    ? 1000
    : (scales.get(follower(tokens, to) ?? "") ?? 1);
  if (scale > 1) {
    to++;
    // "One million and a half" is 1.5 million.
    if (hasHalf(tokens, to)) {
      value += 0.5;
      to += 2;
    }
  }
  return { value, scale, to };
}

/**
 * What a part without a scale of its own counts after a larger one, or null when
 * it is a new number: "2 million and 500" leaves out the thousand, but "2 million
 * and 3 loaves" does not.
 */
function readLastScale(
  tokens: Token[],
  { value, to }: NumberRead,
  scale: number,
  isJoined: boolean,
): number | null {
  const after = follower(tokens, to);
  const unit = units.get(after ?? "");
  if (unit && unit !== TOMAN) return 1;
  if (!unit && (!isJoined || value < FIRST_NOT_DAY || isCounter(after))) {
    return null;
  }
  return value < 1000 ? scale / 1000 : unit ? 1 : null;
}

/** Parts that get smaller: "2 million and 500 thousand". */
function readQuantity(tokens: Token[], from: number) {
  const first = readPart(tokens, from);
  if (!first) return null;
  let { to, scale } = first;
  let value = first.value * scale;
  while (scale > 1) {
    const isJoined = follower(tokens, to) === AND;
    const next = isJoined ? to + 1 : to;
    const part =
      follower(tokens, next) === undefined ? null : readPart(tokens, next);
    if (!part || part.scale >= scale) break;
    const partScale =
      part.scale > 1
        ? part.scale
        : readLastScale(tokens, part, scale, isJoined);
    if (partScale === null) break;
    value += part.value * partScale;
    ({ to, scale } = part);
  }
  return { value, to, scaled: first.scale > 1 };
}

/** A number without a scale or currency that is still likely money. */
function isLikelyAmount(
  tokens: Token[],
  from: number,
  value: number,
  hasMoneyWord: boolean,
): boolean {
  const { text } = tokens[from];
  if (GROUPED.test(text)) return value >= LARGE;
  const isYear =
    (value >= 1300 && value < 1500) || (value >= 1900 && value < 2100);
  return (
    /^[1-9]\d+$/.test(text) &&
    value >= LARGE &&
    !isYear &&
    !tokens[from + 1]?.glued &&
    (hasMoneyWord || text.endsWith("000"))
  );
}

/** The amount of the sentence. One with a currency comes before others. */
export function findAmount(
  tokens: Token[],
  hasMoneyWord: boolean,
): FoundAmount | null {
  let best: (FoundAmount & { rank: number }) | null = null;
  for (let index = 0; index < tokens.length; index++) {
    const quantity = readQuantity(tokens, index);
    if (!quantity) continue;
    const from = index;
    const { value, scaled, to } = quantity;
    index = to - 1;

    const after = units.get(follower(tokens, to) ?? "");
    const sign = /^[$\u20ac]$/.test(tokens[from - 1]?.text ?? "");
    const before = sign ? units.get(tokens[from - 1].text) : undefined;
    const unit = after ?? before;
    const likely = scaled
      ? !scales.has(tokens[from].text)
      : isLikelyAmount(tokens, from, value, hasMoneyWord);
    if (!unit && (!likely || isCounter(follower(tokens, to)))) continue;

    const { currency, minor: factor } = unit ?? TOMAN;
    const exact = value * factor;
    const minor = Math.round(exact);
    // Reading it back applies the limits of an amount field.
    const valid =
      Math.abs(exact - minor) < 1e-3 &&
      parseAmount(toAmountInput(minor, currency), currency) === minor;
    const isShort = unit === TOMAN && !scaled && value < LARGE;
    const rank = isShort ? 0 : unit ? 2 : scaled ? 1 : 0;
    if (!valid || minor === 0 || (best && best.rank >= rank)) continue;
    best = {
      minor,
      currency,
      isShort,
      rank,
      from: startWith(tokens, before ? from - 1 : from, beforeAmount),
      to: after ? to + 1 : to,
    };
  }
  return best;
}
