import type { IsoDate } from "../calendar/jalali";
import messages from "../messages/fa.json";
import { ownAccounts } from "./accounts";
import { parseAmount, toAmountInput } from "./money";
import type { Account, Currency, Transaction, TransactionType } from "./types";

const DEFAULT_CURRENCY: Currency = "IRR";

/** What the user has typed and chosen about the money of a transaction. */
export interface MoneyInput {
  type: TransactionType;
  accountId: string;
  toAccountId: string;
  /** Empty for a transaction without a category. */
  categoryId: string;
  amount: string;
  toAmount: string;
}

export interface TransactionInput extends MoneyInput {
  occurredOn: IsoDate;
  description: string;
}

export type MoneyErrors = Partial<
  Record<"accountId" | "toAccountId" | "amount" | "toAmount", string>
>;

export function currencyOf(accounts: Account[], id: string | null): Currency {
  return (
    accounts.find((account) => account.id === id)?.currency ?? DEFAULT_CURRENCY
  );
}

/** A transfer between two currencies has a second amount. */
export function needsToAmount(
  { type, accountId, toAccountId }: MoneyInput,
  accounts: Account[],
): boolean {
  return (
    type === "transfer" &&
    accountId !== "" &&
    toAccountId !== "" &&
    currencyOf(accounts, accountId) !== currencyOf(accounts, toAccountId)
  );
}

/** Returns the body for the API, or what the user has to correct. */
export function readMoney(input: MoneyInput, accounts: Account[]) {
  const { type, accountId, toAccountId, categoryId } = input;
  const isTransfer = type === "transfer";
  const hasToAmount = needsToAmount(input, accounts);
  const amount = parseAmount(input.amount, currencyOf(accounts, accountId));
  const toAmount = parseAmount(
    input.toAmount,
    currencyOf(accounts, toAccountId),
  );

  const errors: MoneyErrors = {};
  if (!accountId) errors.accountId = messages.errors.select;
  if (!amount || amount < 0) errors.amount = messages.errors.amount;
  if (isTransfer && !toAccountId) {
    errors.toAccountId = messages.errors.select;
  } else if (isTransfer && toAccountId === accountId) {
    errors.toAccountId = messages.errors.sameAccount;
  }
  if (hasToAmount && (!toAmount || toAmount < 0)) {
    errors.toAmount = messages.errors.amount;
  }
  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors,
    body: {
      type,
      accountId,
      amount,
      ...(isTransfer
        ? { toAccountId, ...(hasToAmount && { toAmount }) }
        : { categoryId: categoryId || null }),
    },
  };
}

/** The same for a transaction that has happened. */
export function readTransaction(input: TransactionInput, accounts: Account[]) {
  const { errors, body } = readMoney(input, accounts);
  if (!body) return { errors };
  const { occurredOn, description } = input;
  return { errors, body: { ...body, occurredOn, description } };
}

type Money = Pick<
  Transaction,
  "type" | "accountId" | "amount" | "toAccountId" | "toAmount" | "categoryId"
>;

/** The form of a stored transaction, or an empty one. */
export function toMoneyInput(accounts: Account[], stored?: Money): MoneyInput {
  if (!stored) {
    const open = ownAccounts(accounts);
    return {
      type: "expense",
      accountId: open.length === 1 ? open[0].id : "",
      toAccountId: "",
      categoryId: "",
      amount: "",
      toAmount: "",
    };
  }
  const { type, accountId, toAccountId, categoryId, amount, toAmount } = stored;
  return {
    type,
    accountId,
    toAccountId: toAccountId ?? "",
    categoryId: categoryId ?? "",
    amount: toAmountInput(amount, currencyOf(accounts, accountId)),
    toAmount:
      toAmount === null
        ? ""
        : toAmountInput(toAmount, currencyOf(accounts, toAccountId)),
  };
}
