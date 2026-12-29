import {
  daysInMonth,
  fromIsoDate,
  shiftMonth,
  toIsoDate,
  type IsoDate,
} from "../calendar/jalali";
import { toLatinDigits } from "../digits";
import type { Recurrence } from "../events/types";
import messages from "../messages/fa.json";
import { parseAmount } from "./money";
import { isOpen, type OpenPlanned, type PlannedTransaction } from "./planned";
import { currencyOf } from "./transaction-input";
import { CURRENCIES, type Account, type Currency } from "./types";

export type DebtStatus = "owedToUser" | "owedByUser" | "settled";

export function debtStatus({ balance }: Account): DebtStatus {
  if (balance === 0) return "settled";
  return balance > 0 ? "owedToUser" : "owedByUser";
}

/** Still to be paid by one side or the other. */
export const isOpenDebt = ({ archived, balance }: Account) =>
  !archived && balance !== 0;

export interface DebtTotals {
  currency: Currency;
  owedToUser: number;
  owedByUser: number;
}

/** What others owe and what the user owes, for each currency with an open debt. */
export function debtTotals(debts: Account[]): DebtTotals[] {
  return CURRENCIES.flatMap((currency) => {
    const open = debts.filter(
      (debt) => isOpenDebt(debt) && debt.currency === currency,
    );
    const sum = (status: DebtStatus) =>
      open
        .filter((debt) => debtStatus(debt) === status)
        .reduce((total, { balance }) => total + Math.abs(balance), 0);
    return open.length === 0
      ? []
      : [
          {
            currency,
            owedToUser: sum("owedToUser"),
            owedByUser: sum("owedByUser"),
          },
        ];
  });
}

/** The API returns planned transactions by their next due date. */
export const nextInstallment = (
  debt: Account,
  planned: PlannedTransaction[],
): OpenPlanned | undefined =>
  planned
    .filter(isOpen)
    .find(
      ({ type, accountId, toAccountId }) =>
        type === "transfer" && [accountId, toAccountId].includes(debt.id),
    );

/** What the user has typed about money between an own account and a debt. */
export interface DebtTransferInput {
  accountId: string;
  /** In the currency of the debt. */
  amount: string;
  /** In the currency of the account, when that is another one. */
  accountAmount: string;
}

export type DebtTransferErrors = Partial<
  Record<keyof DebtTransferInput, string>
>;

const hasErrors = (errors: object) => Object.keys(errors).length > 0;

function readPositive(text: string, currency: Currency): number | undefined {
  const amount = parseAmount(text, currency);
  return amount !== null && amount > 0 ? amount : undefined;
}

/** With a single account there is nothing to choose. */
export const newDebtTransfer = (
  accounts: Account[],
  amount = "",
): DebtTransferInput => ({
  accountId: accounts.length === 1 ? accounts[0].id : "",
  amount,
  accountAmount: "",
});

/** An account in another currency needs the amount in that currency too. */
export const needsAccountAmount = (
  { accountId }: DebtTransferInput,
  currency: Currency,
  accounts: Account[],
) => accountId !== "" && currencyOf(accounts, accountId) !== currency;

/**
 * Money moves into the debt when the user lends or pays back, and out of it
 * when the user borrows or is paid back.
 */
function readTransfer(
  input: DebtTransferInput,
  currency: Currency,
  accounts: Account[],
  intoDebt: boolean,
) {
  const { accountId } = input;
  const isDouble = needsAccountAmount(input, currency, accounts);
  const debtAmount = readPositive(input.amount, currency);
  const accountAmount = isDouble
    ? readPositive(input.accountAmount, currencyOf(accounts, accountId))
    : debtAmount;

  const errors: DebtTransferErrors = {};
  if (!accountId) errors.accountId = messages.errors.select;
  if (!debtAmount) errors.amount = messages.errors.amount;
  if (isDouble && !accountAmount) errors.accountAmount = messages.errors.amount;
  if (hasErrors(errors)) return { errors };
  const [amount, toAmount] = intoDebt
    ? [accountAmount, debtAmount]
    : [debtAmount, accountAmount];
  return {
    errors,
    money: { accountId, amount, ...(isDouble && { toAmount }) },
  };
}

/** A transfer that makes the debt smaller. */
function readRepayment(
  input: DebtTransferInput,
  debt: Account,
  accounts: Account[],
) {
  const intoDebt = debt.balance < 0;
  const { errors, money } = readTransfer(
    input,
    debt.currency,
    accounts,
    intoDebt,
  );
  if (!money) return { errors };
  const { accountId, ...amounts } = money;
  return {
    errors,
    body: {
      type: "transfer" as const,
      accountId: intoDebt ? accountId : debt.id,
      toAccountId: intoDebt ? debt.id : accountId,
      ...amounts,
    },
  };
}

/** Returns the body of a transaction, or what the user has to correct. */
export function readPayment(
  input: DebtTransferInput & { occurredOn: IsoDate },
  debt: Account,
  accounts: Account[],
) {
  const { errors, body } = readRepayment(input, debt, accounts);
  if (!body) return { errors };
  return { errors, body: { ...body, occurredOn: input.occurredOn } };
}

/** The payment is allowed, but it turns the debt around. */
export const isOverpaid = (amount: string, debt: Account) =>
  (parseAmount(amount, debt.currency) ?? 0) > Math.abs(debt.balance);

export const DEBT_DIRECTIONS = ["lent", "borrowed"] as const;
export type DebtDirection = (typeof DEBT_DIRECTIONS)[number];

export interface NewDebtInput extends DebtTransferInput {
  name: string;
  currency: Currency;
  direction: DebtDirection;
  /** The money moves now through an own account. Otherwise it was owed before. */
  moved: boolean;
  occurredOn: IsoDate;
}

export type NewDebtErrors = DebtTransferErrors & { name?: string };

/** Returns the body of an account, or what the user has to correct. */
export function readNewDebt(input: NewDebtInput, accounts: Account[]) {
  const { name, currency, direction, moved, occurredOn } = input;
  const isLent = direction === "lent";
  const amount = readPositive(input.amount, currency);
  const { errors: moneyErrors, money } = readTransfer(
    input,
    currency,
    accounts,
    isLent,
  );

  const errors: NewDebtErrors = {
    ...(!name.trim() && { name: messages.errors.required }),
    ...(moved ? moneyErrors : !amount && { amount: messages.errors.amount }),
  };
  if (hasErrors(errors) || !amount) return { errors };
  return {
    errors,
    body: {
      name,
      type: "debt" as const,
      currency,
      ...(moved
        ? { transfer: { direction, occurredOn, ...money } }
        : { openingBalance: isLent ? amount : -amount }),
    },
  };
}

export const MAX_INSTALLMENTS = 360;

export interface InstallmentsInput extends DebtTransferInput {
  title: string;
  count: string;
  startOn: IsoDate;
  reminders: number[];
}

export type InstallmentsErrors = DebtTransferErrors &
  Partial<Record<"title" | "count", string>>;

export function readCount(text: string): number | null {
  const digits = toLatinDigits(text).trim();
  const count = /^\d{1,3}$/.test(digits) ? Number(digits) : 0;
  return count >= 1 && count <= MAX_INSTALLMENTS ? count : null;
}

/** The same day of a later Jalali month, or the last day of a shorter one. */
export function lastInstallmentOn(startOn: IsoDate, count: number): IsoDate {
  const { day, ...first } = fromIsoDate(startOn);
  const month = shiftMonth(first, count - 1);
  return toIsoDate({ ...month, day: Math.min(day, daysInMonth(month)) });
}

/** Returns the body of a planned transaction, or what the user has to correct. */
export function readInstallments(
  input: InstallmentsInput,
  debt: Account,
  accounts: Account[],
) {
  const { title, startOn, reminders } = input;
  const count = readCount(input.count);
  const { errors: moneyErrors, body } = readRepayment(input, debt, accounts);

  const errors: InstallmentsErrors = {
    ...moneyErrors,
    ...(!title.trim() && { title: messages.errors.required }),
    ...(!count && { count: messages.debts.countError }),
  };
  if (hasErrors(errors) || !count) return { errors };
  const recurrence: Recurrence | null =
    count === 1
      ? null
      : {
          frequency: "monthly",
          interval: 1,
          calendar: "jalali",
          until: lastInstallmentOn(startOn, count),
        };
  return { errors, body: { ...body, title, startOn, recurrence, reminders } };
}

/** What all installments pay together. Null while a number is missing. */
export function installmentsSum(
  { amount, count }: InstallmentsInput,
  { currency }: Account,
): number | null {
  const [each, times] = [readPositive(amount, currency), readCount(count)];
  return each && times ? each * times : null;
}
