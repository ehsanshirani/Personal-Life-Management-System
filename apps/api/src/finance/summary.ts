import type { categoryKind, currency } from '../db/schema.js';
import { toSafeAmount } from './money.js';

type Currency = (typeof currency.enumValues)[number];
type CategoryKind = (typeof categoryKind.enumValues)[number];

export interface SummaryRow {
  currency: Currency;
  type: CategoryKind;
  categoryId: string | null;
  categoryName: string | null;
  total: string | null;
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

/** Totals are kept per currency, because amounts in different currencies cannot be added. */
export function summarize(rows: SummaryRow[]): CurrencySummary[] {
  const summaries = new Map<Currency, CurrencySummary>();

  for (const row of rows) {
    let summary = summaries.get(row.currency);
    if (!summary) {
      summary = {
        currency: row.currency,
        income: 0,
        expense: 0,
        net: 0,
        categories: [],
      };
      summaries.set(row.currency, summary);
    }

    const total = toSafeAmount(row.total);
    summary[row.type] = toSafeAmount(summary[row.type] + total);
    summary.net = summary.income - summary.expense;
    summary.categories.push({
      id: row.categoryId,
      name: row.categoryName,
      kind: row.type,
      total,
    });
  }

  for (const summary of summaries.values()) {
    summary.categories.sort((a, b) => b.total - a.total);
  }
  return [...summaries.values()].sort((a, b) =>
    a.currency.localeCompare(b.currency),
  );
}
