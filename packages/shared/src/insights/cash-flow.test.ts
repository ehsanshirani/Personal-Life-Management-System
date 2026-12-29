import { describe, expect, it } from "vitest";
import { figuresOf, lowestMonth, type MonthForecast } from "./cash-flow";

const month = (change: Partial<MonthForecast> = {}): MonthForecast => ({
  from: "2026-12-22",
  to: "2027-01-20",
  income: 0,
  expense: 0,
  net: 0,
  debtIn: 0,
  debtOut: 0,
  exchanged: 0,
  balance: 0,
  ...change,
});

describe("figuresOf", () => {
  it("leaves out debts and exchanges that never happen", () => {
    expect(figuresOf([month(), month()])).toEqual([
      "income",
      "expense",
      "net",
      "balance",
    ]);
  });

  it("has those that happen in any month, before the balance", () => {
    expect(
      figuresOf([month({ exchanged: -5 }), month({ debtOut: 3 })]).slice(3),
    ).toEqual(["debtOut", "exchanged", "balance"]);
  });
});

describe("lowestMonth", () => {
  it("is the first of equal months", () => {
    const [first, second] = [month({ balance: -1 }), month({ balance: -1 })];
    expect(lowestMonth([month(), first, second])).toBe(first);
  });
});
