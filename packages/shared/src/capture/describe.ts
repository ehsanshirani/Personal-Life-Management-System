import { toPersianDigits } from "../digits";
import { formatDay } from "../events/types";
import { formatAmount } from "../finance/money";
import messages from "../messages/fa.json";
import type { Capture, CaptureContext, CaptureKind } from "./types";

export const CAPTURE_KIND_LABELS: Record<CaptureKind, string> = {
  expense: messages.transactions.types.expense,
  income: messages.transactions.types.income,
  task: messages.agenda.kinds.task,
  event: messages.agenda.kinds.event,
  note: messages.notes.count,
};

/** What a sentence was understood as, in words: kind, amount, day, and so on. */
export function describeCapture(
  capture: Capture,
  { today, accounts, categories }: CaptureContext,
): string[] {
  const { kind, date, time, amount, accountId, categoryId } = capture;
  // A task can have no day. The others are for today when no day is named.
  const day = kind === "task" || kind === "note" ? date : (date ?? today);
  const nameOf = (items: { id: string; name: string }[], id: string | null) =>
    items.find((item) => item.id === id)?.name;
  return [
    CAPTURE_KIND_LABELS[kind],
    amount
      ? `${formatAmount(amount.minor, amount.currency)} ${messages.currency[amount.currency]}`
      : (kind === "expense" || kind === "income") && messages.capture.noAmount,
    day && formatDay(day, today),
    time && `${messages.capture.words.hour} ${toPersianDigits(time)}`,
    nameOf(categories, categoryId),
    nameOf(accounts, accountId),
  ].filter((part) => typeof part === "string");
}
