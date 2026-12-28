import { addDays } from "../calendar/calendar-system";
import { formatDate, type IsoDate } from "../calendar/jalali";
import { formatRecurrence, type Recurrence } from "../events/types";
import messages from "../messages/fa.json";
import { parseAmount } from "./money";
import { currencyOf } from "./transaction-input";
import type { Account, Transaction } from "./types";

/** An expected transaction. It changes no balance until it is recorded. */
export interface PlannedTransaction extends Omit<
  Transaction,
  "occurredOn" | "description"
> {
  title: string;
  /** The first due date, from which the rule counts. */
  startOn: IsoDate;
  /** Null for something that happens once. */
  recurrence: Recurrence | null;
  /** The next due date that is open. Null when the plan is over. */
  nextOn: IsoDate | null;
  /** Minutes before 00:00 on the due date. */
  reminders: number[];
}

/** A due date of a planned transaction that is not settled. */
export interface PlannedDue {
  plannedId: string;
  dueOn: IsoDate;
}

/** One whose next due date is known. */
export type OpenPlanned = PlannedTransaction & { nextOn: IsoDate };

export const isOpen = (planned: PlannedTransaction): planned is OpenPlanned =>
  planned.nextOn !== null;

const t = messages.planned;
const DAYS_SOON = 7;

/** What is overdue or due within a week, today included. */
export function dueSoon(
  planned: PlannedTransaction[],
  today: IsoDate,
): OpenPlanned[] {
  const last = addDays(today, DAYS_SOON - 1);
  return planned.filter(isOpen).filter(({ nextOn }) => nextOn <= last);
}

/** Due date, rule, and accounts in one line. */
export function formatPlannedDetails(
  planned: PlannedTransaction,
  accounts: Account[],
): string {
  const nameOf = (id: string) =>
    accounts.find((account) => account.id === id)?.name;
  const { accountId, toAccountId, nextOn, recurrence } = planned;
  const { from, to } = messages.transactions;
  return [
    nextOn ? `${t.dueOn}: ${formatDate(nextOn)}` : t.finished,
    recurrence && formatRecurrence(recurrence),
    toAccountId
      ? `${from} ${nameOf(accountId)} ${to} ${nameOf(toAccountId)}`
      : nameOf(accountId),
  ]
    .filter(Boolean)
    .join(" \u00b7 ");
}

/** What the user has typed to record a due date. */
export interface RecordInput {
  amount: string;
  toAmount: string;
  occurredOn: IsoDate;
}

/** A transfer between two currencies has a second amount. */
export function hasTwoAmounts(
  { accountId, toAccountId }: PlannedTransaction,
  accounts: Account[],
): boolean {
  return (
    toAccountId !== null &&
    currencyOf(accounts, accountId) !== currencyOf(accounts, toAccountId)
  );
}

/** Returns the body for the API, or what the user has to correct. */
export function readRecord(
  input: RecordInput,
  planned: OpenPlanned,
  accounts: Account[],
) {
  const read = (text: string, accountId: string | null) => {
    const amount = parseAmount(text, currencyOf(accounts, accountId));
    return amount !== null && amount > 0 ? amount : undefined;
  };
  const isDouble = hasTwoAmounts(planned, accounts);
  const amount = read(input.amount, planned.accountId);
  const toAmount = read(input.toAmount, planned.toAccountId);

  const errors: Partial<Record<"amount" | "toAmount", string>> = {};
  if (!amount) errors.amount = messages.errors.amount;
  if (isDouble && !toAmount) errors.toAmount = messages.errors.amount;
  if (Object.keys(errors).length > 0) return { errors };
  return {
    errors,
    body: {
      dueOn: planned.nextOn,
      occurredOn: input.occurredOn,
      amount,
      ...(isDouble && { toAmount }),
    },
  };
}
