import type { IsoDate } from "../calendar/jalali";

export const CURRENCIES = ["IRR", "USD", "EUR"] as const;
/** The types of a normal account. A debt is not one of them, and never becomes one. */
export const ACCOUNT_TYPES = ["bank", "cash", "wallet"] as const;
export const CATEGORY_KINDS = ["expense", "income"] as const;
export const TRANSACTION_TYPES = ["expense", "income", "transfer"] as const;

export type Currency = (typeof CURRENCIES)[number];
export type AccountType = (typeof ACCOUNT_TYPES)[number] | "debt";
export type CategoryKind = (typeof CATEGORY_KINDS)[number];
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: Currency;
  openingBalance: number;
  /** Of a debt: positive when they owe the user, negative when the user owes. */
  balance: number;
  archived: boolean;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  archived: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  accountId: string;
  amount: number;
  toAccountId: string | null;
  toAmount: number | null;
  categoryId: string | null;
  occurredOn: IsoDate;
  description: string;
}

export interface TransactionPage {
  items: Transaction[];
  total: number;
}

export interface CurrencySummary {
  currency: Currency;
  income: number;
  expense: number;
  net: number;
  categories: {
    id: string | null;
    name: string | null;
    kind: CategoryKind;
    total: number;
  }[];
}

export interface Summary {
  currencies: CurrencySummary[];
}
