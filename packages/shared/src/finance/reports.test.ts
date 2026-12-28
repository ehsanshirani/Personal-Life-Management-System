import { describe, expect, it } from "vitest";
import messages from "../messages/fa.json";
import {
  axisTicks,
  compareExpenses,
  currenciesOf,
  formatShare,
  monthsIn,
  summarizePeriod,
  type CurrencyMonth,
  type MonthReport,
} from "./reports";
import type { CurrencySummary } from "./types";

const summary = (change: Partial<CurrencySummary>): CurrencySummary => ({
  currency: "IRR",
  income: 0,
  expense: 0,
  net: 0,
  categories: [],
  ...change,
});
const month = (change: Partial<CurrencyMonth> = {}): CurrencyMonth => ({
  from: "2026-12-22",
  income: 0,
  expense: 0,
  net: 0,
  categories: [],
  ...change,
});
const expense = (id: string | null, total: number) => ({
  id,
  name: id,
  kind: "expense" as const,
  total,
});

describe("currencies of a report", () => {
  const report: MonthReport[] = [
    {
      from: "2026-10-23",
      to: "2026-11-21",
      currencies: [summary({ currency: "USD", expense: 5, net: -5 })],
    },
    { from: "2026-11-22", to: "2026-12-21", currencies: [] },
    {
      from: "2026-12-22",
      to: "2027-01-20",
      currencies: [summary({ income: 30, net: 30 })],
    },
  ];

  it("lists each currency that occurs once, in a fixed order", () => {
    expect(currenciesOf(report)).toEqual(["IRR", "USD"]);
    expect(currenciesOf([])).toEqual([]);
  });

  it("fills the months without the currency with zeros", () => {
    expect(monthsIn(report, "USD")).toEqual([
      month({ from: "2026-10-23", expense: 5, net: -5 }),
      month({ from: "2026-11-22" }),
      month({ from: "2026-12-22" }),
    ]);
  });
});

describe("summarizePeriod", () => {
  it("leaves empty months out of the average", () => {
    const months = [
      month(),
      month({ expense: 300, net: -300 }),
      // A month with only income counts: its expense is really zero.
      month({ income: 900, net: 900 }),
    ];
    expect(summarizePeriod(months, "IRR")).toEqual({
      net: 600,
      monthCount: 2,
      averageExpense: 150,
    });
  });

  it("rounds the average to the smallest unit that is shown", () => {
    const months = [100, 100, 101].map((value) => month({ expense: value }));
    expect(summarizePeriod(months, "IRR").averageExpense).toBe(100);
    months.push(month({ expense: 131 }));
    expect(summarizePeriod(months, "IRR").averageExpense).toBe(110);
    expect(summarizePeriod(months, "USD").averageExpense).toBe(108);
  });

  it("does not divide by zero", () => {
    expect(summarizePeriod([month()], "IRR")).toEqual({
      net: 0,
      monthCount: 0,
      averageExpense: 0,
    });
  });
});

describe("compareExpenses", () => {
  it("has the categories of both months, the largest of this month first", () => {
    const current = month({
      categories: [
        { id: "salary", name: "salary", kind: "income", total: 999 },
        expense("food", 40),
        expense(null, 70),
      ],
    });
    const previous = month({
      categories: [expense("trip", 500), expense("food", 60)],
    });
    expect(compareExpenses(current, previous)).toEqual([
      { id: null, name: null, current: 70, previous: 0 },
      { id: "food", name: "food", current: 40, previous: 60 },
      { id: "trip", name: "trip", current: 0, previous: 500 },
    ]);
  });

  it("is empty when neither month has expenses", () => {
    expect(compareExpenses(month(), month())).toEqual([]);
  });
});

describe("formatShare", () => {
  it.each([
    [1, 3, "\u06f3\u06f3\u066a"],
    [3, 3, "\u06f1\u06f0\u06f0\u066a"],
    [0, 3, "\u06f0\u066a"],
    [0, 0, "\u06f0\u066a"],
    [1, 1000, messages.reports.belowOnePercent],
    [999, 1000, messages.reports.aboveMostPercent],
  ])("formats %i of %i", (part, total, expected) => {
    expect(formatShare(part, total)).toBe(expected);
  });
});

describe("axisTicks", () => {
  it.each([
    [1, [0, 1]],
    [3, [0, 1, 2, 3]],
    [1000, [0, 500, 1000]],
    [1001, [0, 500, 1000, 1500]],
    [45_000_000, [0, 20_000_000, 40_000_000, 60_000_000]],
    [0, [0, 1]],
  ])("covers %i", (max, expected) => {
    expect(axisTicks(max)).toEqual(expected);
  });

  it("reaches the maximum in at most three steps", () => {
    for (let max = 1; max < 1e13; max = Math.ceil(max * 1.37)) {
      const ticks = axisTicks(max);
      expect(ticks.length).toBeLessThanOrEqual(4);
      expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(max);
    }
  });
});
