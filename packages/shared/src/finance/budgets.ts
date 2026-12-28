import {
  daysInMonth,
  fromIsoDate,
  monthKey,
  type IsoDate,
  type JalaliMonth,
} from "../calendar/jalali";
import messages from "../messages/fa.json";
import { parseAmount } from "./money";
import type { Category, Currency } from "./types";

/** The limit of a month, and what was spent in it. */
export interface Budget {
  /** Null for the expenses of all categories together. */
  categoryId: string | null;
  currency: Currency;
  /** The month from which this limit holds. */
  startsOn: IsoDate;
  /** The month from which another limit holds or the budget ends, if any. */
  nextStartsOn: IsoDate | null;
  amount: number;
  spent: number;
}

/** Below zero, `left` is how much the limit is exceeded. */
export function budgetProgress({ amount, spent }: Budget) {
  return {
    left: amount - spent,
    /** Rounded down, so that 100 means that nothing is left. */
    percent: Math.floor((spent * 100) / amount),
  };
}

export function budgetName(
  { categoryId }: Budget,
  categories: Category[],
): string {
  if (categoryId === null) return messages.budgets.allExpenses;
  return (
    categories.find(({ id }) => id === categoryId)?.name ??
    messages.transactions.category
  );
}

/** Days of the month after today. Null when it is not the current month. */
export function daysLeft(month: JalaliMonth, today: IsoDate): number | null {
  const current = fromIsoDate(today);
  return monthKey(month) === monthKey(current)
    ? daysInMonth(month) - current.day
    : null;
}

/** Stands for the budget of all expenses in the form. */
const ALL_EXPENSES = "all";

/** What can still get a budget in this currency, as the options of a select. */
export function budgetChoices(
  budgets: Budget[],
  categories: Category[],
  currency: Currency,
) {
  const taken = new Set(
    budgets
      .filter((budget) => budget.currency === currency)
      .map(({ categoryId }) => categoryId ?? ALL_EXPENSES),
  );
  return [
    { value: ALL_EXPENSES, label: messages.budgets.allExpenses },
    ...categories
      .filter(({ kind, archived }) => kind === "expense" && !archived)
      .map(({ id, name }) => ({ value: id, label: name })),
  ].filter(({ value }) => !taken.has(value));
}

/** What the user has typed and chosen. */
export interface BudgetInput {
  /** One of the choices, or empty. */
  target: string;
  currency: Currency;
  amount: string;
}

export type BudgetErrors = Partial<Record<"target" | "amount", string>>;

export function toBudgetTarget({ categoryId }: Budget): string {
  return categoryId ?? ALL_EXPENSES;
}

/** Returns the limit for the API, or what the user has to correct. */
export function readBudget({ target, currency, amount: text }: BudgetInput) {
  const amount = parseAmount(text, currency);
  const errors: BudgetErrors = {};
  if (!target) errors.target = messages.errors.select;
  if (!amount || amount < 0) errors.amount = messages.errors.amount;
  if (Object.keys(errors).length > 0) return { errors };

  const categoryId = target === ALL_EXPENSES ? null : target;
  return { errors, body: { categoryId, currency, amount } };
}
