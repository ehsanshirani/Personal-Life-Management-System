import type { IsoDate } from "../calendar/jalali";
import type { Currency } from "../finance/types";

/** What planned transactions do to the normal accounts in one month. */
export interface MonthForecast {
  from: IsoDate;
  to: IsoDate;
  income: number;
  expense: number;
  net: number;
  /** From and to debt accounts, which are not money of the user. */
  debtIn: number;
  debtOut: number;
  /** What transfers between two currencies add to this one, or take from it. */
  exchanged: number;
  /** At the end of the month. */
  balance: number;
}

export interface CurrencyForecast {
  currency: Currency;
  /** The current one. */
  balance: number;
  dueCount: number;
  /** Counted in the first month. */
  overdueCount: number;
  months: MonthForecast[];
}

const RARE_FIGURES = ["debtIn", "debtOut", "exchanged"] as const;

/** The columns of the table. Many users have no debts and one currency. */
export function figuresOf(months: MonthForecast[]) {
  return [
    "income" as const,
    "expense" as const,
    "net" as const,
    ...RARE_FIGURES.filter((key) => months.some((month) => month[key] !== 0)),
    "balance" as const,
  ];
}

/** The first month with the lowest balance at its end. */
export function lowestMonth(months: MonthForecast[]): MonthForecast {
  return months.reduce((lowest, month) =>
    month.balance < lowest.balance ? month : lowest,
  );
}
