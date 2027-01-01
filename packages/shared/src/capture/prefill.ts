import { addDays } from "../calendar/calendar-system";
import type { IsoDate } from "../calendar/jalali";
import { ownAccounts } from "../finance/accounts";
import { toAmountInput } from "../finance/money";
import {
  currencyOf,
  toMoneyInput,
  type TransactionInput,
} from "../finance/transaction-input";
import type { Account } from "../finance/types";
import type { Capture } from "./types";

/** The named account, the only one of that currency, or the usual choice. */
function chooseAccount(
  { amount, accountId }: Capture,
  accounts: Account[],
): string {
  const sameCurrency = ownAccounts(accounts).filter(
    (account) => account.currency === amount?.currency,
  );
  return (
    accountId ??
    (sameCurrency.length === 1
      ? sameCurrency[0].id
      : toMoneyInput(accounts).accountId)
  );
}

/** The account cannot hold the amount, so the form starts without it. */
export const hasOtherCurrency = (capture: Capture, accounts: Account[]) =>
  capture.amount !== null &&
  capture.amount.currency !==
    currencyOf(accounts, chooseAccount(capture, accounts));

/** The form of a transaction, filled in with what the sentence says. */
export function toTransactionInput(
  capture: Capture,
  accounts: Account[],
  today: IsoDate,
): TransactionInput {
  const { kind, title, date, amount, categoryId } = capture;
  return {
    ...toMoneyInput(accounts),
    type: kind === "income" ? "income" : "expense",
    accountId: chooseAccount(capture, accounts),
    categoryId: categoryId ?? "",
    amount:
      amount && !hasOtherCurrency(capture, accounts)
        ? toAmountInput(amount.minor, amount.currency)
        : "",
    occurredOn: date ?? today,
    description: title,
  };
}

/** The form of an event. With a time it takes one hour. */
export function toEventInput(
  { title, date, time }: Capture,
  today: IsoDate,
): {
  title: string;
  startOn: IsoDate;
  endOn: IsoDate;
  time: { start: string; end: string } | null;
} {
  const startOn = date ?? today;
  if (!time) return { title, startOn, endOn: startOn, time: null };
  const [hour, minute] = time.split(":");
  const end = `${String((Number(hour) + 1) % 24).padStart(2, "0")}:${minute}`;
  return {
    title,
    startOn,
    endOn: end < time ? addDays(startOn, 1) : startOn,
    time: { start: time, end },
  };
}
