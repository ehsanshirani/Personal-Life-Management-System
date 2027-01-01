import messages from "../messages/fa.json";
import { addDays, daysBetween } from "../calendar/calendar-system";
import { findAmount } from "./amount";
import { findDate } from "./date";
import { findNamed } from "./names";
import { findDayPart, findTime, suggestTime } from "./time";
import {
  findAll,
  matchAny,
  normalize,
  startWith,
  tokenize,
  toPhrases,
  wordSet,
  type Span,
  type Token,
} from "./tokens";
import type { Capture, CaptureContext, CaptureKind } from "./types";

const words = messages.capture.words;
const expenseVerbs = toPhrases(words.expenseVerbs);
const expenseNouns = toPhrases(words.expenseNouns);
const incomeVerbs = toPhrases(words.incomeVerbs);
const incomeNouns = toPhrases(words.incomeNouns);
const gotVerbs = toPhrases(words.gotVerbs);
const gotMoney = toPhrases(words.gotMoney);
const evenings = toPhrases(words.evenings);
const meetings = toPhrases(words.meetings);
const instructions = toPhrases(words.instructions);
const reminders = toPhrases(words.reminders);
const notes = toPhrases(words.notes);
const beforeAccount = wordSet(words.beforeAccount);
const edges = wordSet(words.edges);
const FROM = normalize(words.from);

/** Nobody records a payment of so long ago without naming its year. */
const HALF_A_YEAR = 183;

/**
 * Reads a sentence. With `chosen`, it is read as that kind: words that the kind
 * has no field for, such as the amount of a task, stay in the title.
 */
export function parseCapture(
  text: string,
  { today, accounts, categories }: CaptureContext,
  chosen?: CaptureKind,
): Capture {
  const prefix = readNotePrefix(text);
  const sentence = text.slice(prefix);
  const tokens = tokenize(sentence);
  const has = (phrases: typeof notes) => findAll(tokens, phrases).length > 0;

  const spent = findAll(tokens, expenseVerbs);
  const received = findAll(tokens, incomeVerbs);
  const isIncomeNoun = has(incomeNouns);
  const isExpenseNoun = has(expenseNouns);
  const isInstruction = has(instructions) || has(reminders);
  const got = findAll(tokens, gotVerbs);
  const verbs = [...spent, ...received, ...got];

  const amount = findAmount(
    tokens,
    verbs.length > 0 || isIncomeNoun || isExpenseNoun,
  );
  const pastDate = findDate(tokens, today, true, amount);
  const futureDate = findDate(tokens, today, false, amount);
  const isAhead =
    pastDate !== null &&
    futureDate !== null &&
    futureDate.date > today &&
    daysBetween(pastDate.date, today) > HALF_A_YEAR;
  const timeBeside = [amount, futureDate, futureDate?.also ?? null];
  const clock = findTime(
    tokens,
    timeBeside,
    futureDate?.night ?? false,
    has(evenings),
  );
  const account = findNamed(tokens, accounts);
  const accountPart = account && withJoining(tokens, account);

  /** "Got" is said for a loaf of bread and for money from somebody. */
  function isGotMoney(): boolean {
    const isIn = (index: number, span: Span | null) =>
      span !== null && index >= span.from && index < span.to;
    const parts = [amount, pastDate, accountPart, ...got];
    return (
      isIncomeNoun ||
      has(gotMoney) ||
      tokens.some(({ text }, i) => text === FROM && !isIn(i, accountPart)) ||
      tokens.every((_, index) => parts.some((span) => isIn(index, span)))
    );
  }

  function guess(): CaptureKind {
    if (prefix > 0) return "note";
    const isMeeting = has(meetings) && !isInstruction;
    if (amount && spent.length > 0) return "expense";
    if (amount && received.length > 0) return "income";
    if (amount && got.length > 0) return isGotMoney() ? "income" : "expense";
    // What is still to come has not been spent.
    const isToCome = isAhead || (pastDate && pastDate.date > today);
    if (amount && !isInstruction && !isToCome) {
      if (isIncomeNoun) return "income";
      if (isExpenseNoun || !isMeeting || !clock) return "expense";
    }
    return clock || (isMeeting && !isExpenseNoun) ? "event" : "task";
  }

  const kind = chosen ?? guess();
  const capture: Capture = {
    kind,
    title: sentence.trim() || text.trim(),
    date: null,
    time: null,
    amount: null,
    accountId: null,
    categoryId: null,
  };
  if (kind === "note") return capture;

  const isTransaction = kind === "expense" || kind === "income";
  // "Bought a ticket for 5 Bahman": the day is not that of the payment.
  const paidOn = isAhead ? (verbs.length > 0 ? null : futureDate) : pastDate;
  const date = isTransaction ? paidOn : futureDate;
  const known: (Span | null | undefined)[] = [date?.also];
  capture.date = date?.date ?? null;
  // "Tonight" is more than the due date of a task says.
  if (kind !== "task" || !date?.night) known.push(date);

  if (isTransaction) {
    // The user has to say whether a short amount means thousands.
    if (amount && !amount.isShort) {
      capture.amount = { minor: amount.minor, currency: amount.currency };
      known.push(amount);
    }
    capture.accountId = account?.id ?? null;
    capture.categoryId =
      findNamed(
        tokens,
        categories.filter((item) => item.kind === kind && !item.archived),
      )?.id ?? null;
    known.push(date && findDayPart(tokens, [date], false), ...verbs);
    known.push(accountPart);
  }

  if (kind === "event") {
    const part = findDayPart(tokens, [date, clock], true);
    const suggested = part
      ? suggestTime(part.part)
      : date?.night
        ? suggestTime("night")
        : null;
    const found = clock ?? suggested;
    capture.time = found?.time ?? null;
    if (found?.nextDay) capture.date = addDays(capture.date ?? today, 1);
    known.push(clock, part);
  }

  if (!isTransaction) known.push(...findAll(tokens, reminders));
  capture.title =
    toTitle(sentence, tokens, known, isTransaction) || capture.title;
  return capture;
}

/** The length of "note:" at the start, or 0. */
function readNotePrefix(text: string): number {
  const tokens = tokenize(text);
  const to = tokens.length > 0 ? matchAny(tokens, 0, notes) : null;
  if (to === null) return 0;
  const { end } = tokens[to - 1];
  const sign = /^\s*[:\uff1a]/.exec(text.slice(end));
  return sign ? end + sign[0].length : 0;
}

/** "From the account X" is known, but X alone can also be a shop. */
function withJoining(tokens: Token[], { from, to }: Span): Span | null {
  const start = startWith(tokens, from, beforeAccount);
  return start < from ? { from: start, to } : null;
}

/** What is left without the known parts. Empty when that is nothing. */
function toTitle(
  sentence: string,
  tokens: Token[],
  known: (Span | null | undefined)[],
  isTransaction: boolean,
): string {
  const left = tokens.map(
    (_, index) =>
      !known.some((span) => span && index >= span.from && index < span.to),
  );
  if (isTransaction) {
    // "For clothes" becomes "clothes".
    const isEdge = (index: number) =>
      !left[index] || edges.has(tokens[index].text);
    for (let i = 0; i < tokens.length && isEdge(i); i++) left[i] = false;
    for (let i = tokens.length - 1; i >= 0 && isEdge(i); i--) left[i] = false;
  }
  if (!left.includes(true)) return "";
  if (!left.includes(false)) return sentence.trim();

  let title = "";
  let at = 0;
  tokens.forEach((token, index) => {
    if (left[index]) return;
    title += `${sentence.slice(at, token.start)} `;
    at = token.end;
  });
  title += sentence.slice(at);
  return title
    .replace(/[\u200c\u200d]*\s[\s\u200c\u200d]*/g, " ")
    .replace(/ (?=[\u060c\u061b,;])/g, "")
    .replace(/^[\s\u060c\u061b,;.:\-\u2013]+/, "")
    .replace(/[\s\u060c\u061b,;:\-\u2013]+$/, "");
}
