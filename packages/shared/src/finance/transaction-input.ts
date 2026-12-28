import type { IsoDate } from "../calendar/jalali";
import messages from "../messages/fa.json";
import { parseAmount } from "./money";
import type { Account, Currency, TransactionType } from "./types";

const DEFAULT_CURRENCY: Currency = "IRR";

/** What the user has typed and chosen in a transaction form. */
export interface TransactionInput {
  type: TransactionType;
  accountId: string;
  toAccountId: string;
  /** Empty for a transaction without a category. */
  categoryId: string;
  amount: string;
  toAmount: string;
  occurredOn: IsoDate;
  description: string;
}

export type TransactionErrors = Partial<
  Record<"accountId" | "toAccountId" | "amount" | "toAmount", string>
>;

export function currencyOf(accounts: Account[], id: string | null): Currency {
  return (
    accounts.find((account) => account.id === id)?.currency ?? DEFAULT_CURRENCY
  );
}

/** A transfer between two currencies has a second amount. */
export function needsToAmount(
  { type, accountId, toAccountId }: TransactionInput,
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
export function readTransaction(input: TransactionInput, accounts: Account[]) {
  const { type, accountId, toAccountId, categoryId } = input;
  const isTransfer = type === "transfer";
  const hasToAmount = needsToAmount(input, accounts);
  const amount = parseAmount(input.amount, currencyOf(accounts, accountId));
  const toAmount = parseAmount(
    input.toAmount,
    currencyOf(accounts, toAccountId),
  );

  const errors: TransactionErrors = {};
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
      occurredOn: input.occurredOn,
      description: input.description,
      ...(isTransfer
        ? { toAccountId, ...(hasToAmount && { toAmount }) }
        : { categoryId: categoryId || null }),
    },
  };
}
