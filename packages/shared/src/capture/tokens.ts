import { toLatinDigits } from "../digits";
import messages from "../messages/fa.json";

const words = messages.capture.words;

export interface Token {
  /** In one spelling, with Latin digits. */
  text: string;
  /** Where it is in the sentence. */
  start: number;
  end: number;
  /** Nothing, or only a half-space, is between it and the token before. */
  glued: boolean;
  /** A comma or another sign is between it and the token before. */
  apart: boolean;
}

/** Tokens from `from` up to `to`, without `to`. */
export interface Span {
  from: number;
  to: number;
}

// Written out, because not every JavaScript engine knows \p{L}.
const TOKEN =
  /[a-z][a-z0-9]*|[\u00c0-\u024f\u0620-\u065f\u066e-\u06d3\u06d5-\u06ef\u06fa-\u06ff]+|\d+(?:[.,:/\-\u066b\u066c\u060c]\d+)*|[$\u20ac]/gi;
const MARKS = /[\u0640\u064b-\u065f\u0670]/g;

const SPELLINGS: Record<string, string> = {
  "\u064a": "\u06cc",
  "\u0649": "\u06cc",
  "\u0626": "\u06cc",
  "\u0643": "\u06a9",
  "\u0622": "\u0627",
  "\u0623": "\u0627",
  "\u0625": "\u0627",
  "\u0629": "\u0647",
  "\u06c0": "\u0647",
  "\u0624": "\u0648",
};

/** One spelling for letters that are typed in more than one way. */
export const normalize = (word: string) =>
  word
    .toLowerCase()
    .replace(MARKS, "")
    .replace(
      /[\u0622-\u0626\u0629\u0643\u0649\u064a\u06c0]/g,
      (letter) => SPELLINGS[letter],
    );

// The longest comes first, so that 300 is not read as 30 and 100.
const numberWords = [
  words.and,
  words.half,
  ...Object.keys(words.numbers),
  ...Object.keys(words.scales),
  ...Object.values(words.currencies).flat(),
]
  .map(normalize)
  .sort((a, b) => b.length - a.length);

/** Parts of number words that are written as one, such as "500thousandtoman". */
function splitNumberWord(word: string): string[] {
  const parts: string[] = [];
  for (let rest = word; rest; rest = rest.slice(parts.at(-1)!.length)) {
    const part = numberWords.find((item) => rest.startsWith(item));
    if (!part) return [word];
    parts.push(part);
  }
  return parts;
}

export function tokenize(sentence: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const match of toLatinDigits(sentence).matchAll(TOKEN)) {
    const between = sentence.slice(last, match.index);
    const end = match.index + match[0].length;
    const text = normalize(match[0]);
    last = end;
    if (!text) continue;

    const parts = splitNumberWord(text);
    // With vowel marks the lengths differ, and the word stays whole.
    const isSplit = parts.length > 1 && text.length === match[0].length;
    let start = match.index;
    for (const [index, part] of (isSplit ? parts : [text]).entries()) {
      tokens.push({
        text: part,
        start,
        end: isSplit ? start + part.length : end,
        glued:
          tokens.length > 0 && (index > 0 || /^[\u200c\u200d]*$/.test(between)),
        apart: index === 0 && /[^\s\u200c-\u200f]/.test(between),
      });
      start += part.length;
    }
  }
  return tokens;
}

/** The text of a token that follows the one before it without a sign between. */
export function follower(tokens: Token[], index: number): string | undefined {
  const token = tokens[index];
  return token && !token.apart ? token.text : undefined;
}

export interface Phrase {
  text: string;
  /** Lengths after which the phrase may be written with a space. */
  cuts: Set<number>;
}

export function toPhrase(source: string): Phrase {
  const cuts = new Set<number>();
  let text = "";
  for (const token of tokenize(source)) {
    text += token.text;
    cuts.add(text.length);
  }
  return { text, cuts };
}

/** The longest comes first, because the first match counts. */
export const toPhrases = (sources: string[]) =>
  sources.map(toPhrase).sort((a, b) => b.text.length - a.text.length);

const suffixes = new Set(words.suffixes.map(normalize));
export const isSuffix = (token: Token | undefined) =>
  token !== undefined && token.glued && suffixes.has(token.text);

/**
 * Where the phrase ends when it starts at the token, otherwise null. Spaces,
 * half-spaces, and nothing between its words are the same. A space where the
 * phrase has none is not: "to me" is not the month with the same letters.
 */
export function matchPhrase(
  tokens: Token[],
  from: number,
  { text, cuts }: Phrase,
): number | null {
  let length = 0;
  for (let index = from; index < tokens.length; index++) {
    const token = tokens[index];
    if (index > from && (token.apart || (!token.glued && !cuts.has(length)))) {
      return null;
    }
    if (!text.startsWith(token.text, length)) return null;
    length += token.text.length;
    // "Saturdays" is not a Saturday.
    if (length === text.length) {
      return isSuffix(tokens[index + 1]) ? null : index + 1;
    }
  }
  return null;
}

export function matchAny(
  tokens: Token[],
  from: number,
  phrases: Phrase[],
): number | null {
  for (const phrase of phrases) {
    const to = matchPhrase(tokens, from, phrase);
    if (to !== null) return to;
  }
  return null;
}

/** Every place where one of the phrases is. */
export function findAll(tokens: Token[], phrases: Phrase[]): Span[] {
  const spans: Span[] = [];
  for (let from = 0; from < tokens.length; from++) {
    const to = matchAny(tokens, from, phrases);
    if (to === null) continue;
    spans.push({ from, to });
    from = to - 1;
  }
  return spans;
}

/** Moves the start back over joining words such as "until" or "on the day". */
export function startWith(
  tokens: Token[],
  from: number,
  joining: Set<string>,
): number {
  let start = from;
  while (
    start > 0 &&
    !tokens[start].apart &&
    joining.has(tokens[start - 1].text)
  ) {
    start--;
  }
  return start;
}

export const wordSet = (list: string[]) => new Set(list.map(normalize));
