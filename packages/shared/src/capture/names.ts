import messages from "../messages/fa.json";
import {
  isSuffix,
  tokenize,
  toPhrase,
  wordSet,
  type Phrase,
  type Span,
  type Token,
} from "./tokens";

const generic = wordSet(messages.capture.words.generic);
/** The plural endings. */
const PLURAL = /\u0647\u0627(?:\u06cc|\u06cc\u06cc)?$/;

/** Here a space inside the name can no longer make two other words of it. */
const LONG_NAME = 6;

/** Without a plural ending, except where it is most of a short word. */
const toStem = (word: string) =>
  word.length > 4 ? word.replace(PLURAL, "") : word;

/** Like matchPhrase, but for whole words, with or without endings. */
function matchName(
  tokens: Token[],
  from: number,
  { text, cuts }: Phrase,
): number | null {
  if (tokens[from].glued) return null;
  const isLong = text.length >= LONG_NAME;
  let read = "";
  for (let index = from; index < tokens.length; index++) {
    const token = tokens[index];
    if (index > from && token.apart) return null;
    if (!token.glued && read && !cuts.has(read.length) && !isLong) return null;
    read += token.text;
    const next = tokens[index + 1];
    if (read === text && isSuffix(next)) return index + 2;
    if (!next?.glued && (read === text || toStem(read) === text)) {
      return index + 1;
    }
    if (read.length > text.length + 4) return null;
  }
  return null;
}

function findName(tokens: Token[], phrase: Phrase): Span | null {
  for (let from = 0; from < tokens.length; from++) {
    const to = matchName(tokens, from, phrase);
    if (to !== null) return { from, to };
  }
  return null;
}

const toNamePhrase = (name: string): Phrase => {
  const phrase = toPhrase(name);
  return { ...phrase, text: toStem(phrase.text) };
};

/** Groups tokens that are written as one word. */
function toWords(name: string): string[] {
  const words: string[] = [];
  for (const { text, glued } of tokenize(name)) {
    if (glued) words[words.length - 1] += text;
    else words.push(text);
  }
  return words.filter(
    (word) => word.length > 1 && !generic.has(word) && !/^\d/.test(word),
  );
}

/**
 * The item whose name, or most of its words, is in the sentence. Null when two
 * items fit equally well.
 */
export function findNamed<Item extends { id: string; name: string }>(
  tokens: Token[],
  items: Item[],
): (Span & { id: string }) | null {
  let best: (Span & { id: string; score: number }) | null = null;
  let isTie = false;
  for (const { id, name } of items) {
    const phrase = toNamePhrase(name);
    const whole = phrase.text ? findName(tokens, phrase) : null;
    const words = toWords(name)
      .map((word) => findName(tokens, toNamePhrase(word)))
      .filter((span) => span !== null);
    const span = whole ?? words[0];
    if (!span) continue;
    // A whole name counts more than any number of its words.
    const score = whole ? 100 + phrase.text.length : words.length;
    if (!best || score > best.score) {
      best = { ...span, id, score };
      isTie = false;
    } else if (score === best.score) {
      isTie = true;
    }
  }
  return isTie ? null : best;
}
