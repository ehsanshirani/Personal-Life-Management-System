import { describe, expect, it } from "vitest";
import {
  budgetChoices,
  budgetProgress,
  daysLeft,
  readBudget,
  toBudgetTarget,
  type Budget,
} from "./budgets";
import type { Category } from "./types";

const budget = (change: Partial<Budget> = {}): Budget => ({
  categoryId: "food",
  currency: "IRR",
  startsOn: "2026-12-22",
  nextStartsOn: null,
  amount: 1000,
  spent: 0,
  ...change,
});
const category = (id: string, change: Partial<Category> = {}): Category => ({
  id,
  name: id,
  kind: "expense",
  archived: false,
  ...change,
});

describe("budgetProgress", () => {
  it.each([
    [0, 1000, 0],
    [290, 710, 29],
    [999, 1, 99],
    [1000, 0, 100],
    [1001, -1, 100],
    [2500, -1500, 250],
  ])("of %i spent from 1000", (spent, left, percent) => {
    expect(budgetProgress(budget({ spent }))).toEqual({ left, percent });
  });
});

describe("daysLeft", () => {
  it("counts the days after today in the current month only", () => {
    // 8 Dey 1405. Dey has 30 days.
    const dey = { year: 1405, month: 10 };
    expect(daysLeft(dey, "2026-12-29")).toBe(22);
    expect(daysLeft(dey, "2027-01-20")).toBe(0);
    expect(daysLeft(dey, "2027-01-21")).toBeNull();
    expect(daysLeft({ year: 1404, month: 10 }, "2026-12-29")).toBeNull();
  });
});

describe("budgetChoices", () => {
  const categories = [
    category("food"),
    category("rent"),
    category("old", { archived: true }),
    category("salary", { kind: "income" }),
  ];
  const choices = (budgets: Budget[]) =>
    budgetChoices(budgets, categories, "IRR").map(({ value }) => value);
  const total = toBudgetTarget(budget({ categoryId: null }));

  it("offers all expenses and the open expense categories", () => {
    expect(choices([])).toEqual([total, "food", "rent"]);
  });

  it("leaves out what has a budget in the same currency", () => {
    expect(choices([budget(), budget({ categoryId: null })])).toEqual(["rent"]);
    expect(choices([budget({ currency: "USD" })])).toEqual([
      total,
      "food",
      "rent",
    ]);
  });
});

describe("readBudget", () => {
  const read = (change: object = {}) =>
    readBudget({ target: "food", currency: "IRR", amount: "1500", ...change });

  it("reads the limit in the stored unit", () => {
    expect(read().body).toEqual({
      categoryId: "food",
      currency: "IRR",
      amount: 15_000,
    });
    const target = toBudgetTarget(budget({ categoryId: null }));
    expect(read({ target, amount: "\u06f1\u06f2" }).body).toEqual({
      categoryId: null,
      currency: "IRR",
      amount: 120,
    });
  });

  it("asks for a choice and an amount above zero", () => {
    const errorsOf = (change: object) => Object.keys(read(change).errors);
    expect(errorsOf({ target: "", amount: "" })).toEqual(["target", "amount"]);
    expect(errorsOf({ amount: "0" })).toEqual(["amount"]);
    expect(errorsOf({ amount: "-5" })).toEqual(["amount"]);
    expect(errorsOf({ amount: "abc" })).toEqual(["amount"]);
  });
});
