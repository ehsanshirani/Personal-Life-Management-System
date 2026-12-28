import type { IsoDate } from "../calendar/jalali";
import { toPersianDigits } from "../digits";
import messages from "../messages/fa.json";
import { CURRENCIES, type Currency, type CurrencySummary } from "./types";

/** One month of the report. A month without transactions has no currencies. */
export interface MonthReport {
  from: IsoDate;
  to: IsoDate;
  currencies: CurrencySummary[];
}

/** One month in one currency. */
export interface CurrencyMonth extends Omit<CurrencySummary, "currency"> {
  from: IsoDate;
}

export interface ExpenseComparison {
  /** Null for expenses without a category. */
  id: string | null;
  name: string | null;
  current: number;
  previous: number;
}

const PERCENT = "\u066a";

export function currenciesOf(report: MonthReport[]): Currency[] {
  return CURRENCIES.filter((currency) =>
    report.some(({ currencies }) =>
      currencies.some((summary) => summary.currency === currency),
    ),
  );
}

/** Every month of the report. One without this currency has zeros. */
export function monthsIn(
  report: MonthReport[],
  currency: Currency,
): CurrencyMonth[] {
  return report.map(({ from, currencies }) => {
    const summary = currencies.find((item) => item.currency === currency);
    return {
      from,
      income: summary?.income ?? 0,
      expense: summary?.expense ?? 0,
      net: summary?.net ?? 0,
      categories: summary?.categories ?? [],
    };
  });
}

/** Months without any income or expense do not lower the average. */
export function summarizePeriod(months: CurrencyMonth[], currency: Currency) {
  const used = months.filter(({ income, expense }) => income + expense > 0);
  const sum = (key: "expense" | "net") =>
    used.reduce((total, month) => total + month[key], 0);
  // A part of a toman, which is 10 rials, says nothing in an average.
  const unit = currency === "IRR" ? 10 : 1;
  return {
    net: sum("net"),
    monthCount: used.length,
    averageExpense:
      used.length > 0
        ? Math.round(sum("expense") / used.length / unit) * unit
        : 0,
  };
}

/** The expense categories of two months, also those that only one of them has. */
export function compareExpenses(
  current: CurrencyMonth,
  previous: CurrencyMonth,
): ExpenseComparison[] {
  const result = new Map<string | null, ExpenseComparison>();
  const read = (month: CurrencyMonth, side: "current" | "previous") => {
    for (const { id, name, kind, total } of month.categories) {
      if (kind !== "expense") continue;
      const item = result.get(id) ?? { id, name, current: 0, previous: 0 };
      result.set(id, { ...item, [side]: total });
    }
  };
  read(current, "current");
  read(previous, "previous");
  return [...result.values()].sort(
    (a, b) => b.current - a.current || b.previous - a.previous,
  );
}

/** Whole percents, but a small part is never shown as 0 and not quite all never as 100. */
export function formatShare(part: number, total: number): string {
  const percent = total > 0 ? (part / total) * 100 : 0;
  if (percent > 0 && percent < 1) return messages.reports.belowOnePercent;
  if (percent > 99 && percent < 100) return messages.reports.aboveMostPercent;
  return `${toPersianDigits(Math.round(percent))}${PERCENT}`;
}

/** Round values for a chart axis: from 0 to at least the maximum, in at most three steps. */
export function axisTicks(max: number): number[] {
  const minStep = Math.max(1, max / 3);
  const power = 10 ** Math.floor(Math.log10(minStep));
  const factor = [1, 2, 5, 10].find((item) => item * power >= minStep) ?? 10;
  const step = factor * power;
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}
