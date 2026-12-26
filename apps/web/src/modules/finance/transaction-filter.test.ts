import { describe, expect, it } from "vitest";
import {
  parseTransactionFilter,
  transactionsHref,
  type TransactionFilter,
} from "./transaction-filter";

const currentMonth = { year: 1405, month: 10 };
const id = "3f0c1a52-6a0e-4c5e-9d5b-0a4f7f1f2b11";

describe("transaction filter", () => {
  it("defaults to the current month", () => {
    expect(parseTransactionFilter({}, currentMonth)).toEqual({
      month: currentMonth,
      page: 1,
    });
  });

  it("ignores invalid values", () => {
    const params = {
      month: "1405-99",
      type: "gift",
      accountId: "1",
      categoryId: [id, id],
      page: "-3",
    };
    expect(parseTransactionFilter(params, currentMonth)).toEqual({
      month: currentMonth,
      page: 1,
    });
  });

  it.each<TransactionFilter>([
    { month: null, page: 1 },
    { month: { year: 1404, month: 2 }, type: "transfer", page: 3 },
    { month: currentMonth, accountId: id, categoryId: id, page: 1 },
  ])("survives a round trip through the URL", (filter) => {
    const { searchParams } = new URL(transactionsHref(filter), "http://web");
    expect(
      parseTransactionFilter(Object.fromEntries(searchParams), currentMonth),
    ).toEqual(filter);
  });
});
