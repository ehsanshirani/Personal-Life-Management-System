import { describe, expect, it } from "vitest";
import messages from "@plms/shared/messages";
import type {
  FoundTransaction,
  SearchKind,
  SearchResults,
} from "@plms/shared/search/types";
import { resultRows } from "./result-rows";

const none = { items: [], total: 0 };
const empty: SearchResults = {
  transactions: none,
  planned: none,
  tasks: none,
  events: none,
  notes: none,
  accounts: none,
  categories: none,
};

/** The row of a single result. */
const rowOf = <Kind extends SearchKind>(
  kind: Kind,
  item: SearchResults[Kind]["items"][number],
) => resultRows({ ...empty, [kind]: { items: [item], total: 1 } })[kind][0];

const ACCOUNT = "00000000-0000-4000-8000-00000000000a";
const CATEGORY = "00000000-0000-4000-8000-00000000000c";
const lunch: FoundTransaction = {
  id: "1",
  type: "expense",
  description: "Lunch",
  // 1405-10-08
  occurredOn: "2026-12-29",
  amount: 1000,
  currency: "IRR",
  accountId: ACCOUNT,
  accountName: "Wallet",
  toAmount: null,
  toCurrency: null,
  toAccountName: null,
  categoryId: CATEGORY,
  categoryName: "Food",
};

describe("resultRows", () => {
  it("leads to the month, account, and category of a transaction", () => {
    expect(rowOf("transactions", lunch)).toMatchObject({
      title: "Lunch",
      href: `/finance/transactions?month=1405-10&accountId=${ACCOUNT}&categoryId=${CATEGORY}`,
      money: { type: "expense", amount: 1000, currency: "IRR" },
    });
  });

  it("names a transaction without a description by its category", () => {
    const { types, uncategorized } = messages.transactions;
    const row = rowOf("transactions", {
      ...lunch,
      description: "",
      categoryId: null,
      categoryName: null,
    });
    expect(row.title).toBe(`${types.expense}: ${uncategorized}`);
    expect(row.details).toHaveLength(2);
    expect(row.href).not.toContain("categoryId");
  });

  it("shows the second amount only in another currency", () => {
    const transfer: FoundTransaction = {
      ...lunch,
      type: "transfer",
      toAmount: 1000,
      toCurrency: "IRR",
      toAccountName: "Bank",
    };
    expect(rowOf("transactions", transfer).money).not.toHaveProperty(
      "received",
    );
    expect(
      rowOf("transactions", { ...transfer, toAmount: 5, toCurrency: "USD" })
        .money,
    ).toHaveProperty("received", { amount: 5, currency: "USD" });
  });

  it("leads to the view of a task", () => {
    const task = { id: "1", title: "Task", dueOn: null };
    const hrefOf = (status: "in_progress" | "done" | "canceled") =>
      rowOf("tasks", { ...task, status }).href;
    expect(hrefOf("in_progress")).toBe("/tasks?view=open");
    expect(hrefOf("done")).toBe("/tasks?view=done");
    expect(hrefOf("canceled")).toBe("/tasks?view=canceled");
  });

  it("leads to the first day of an event", () => {
    const event = {
      id: "1",
      title: "Trip",
      startOn: "2026-12-29",
      recurrence: null,
    };
    expect(rowOf("events", event).href).toBe("/calendar?day=2026-12-29");
  });

  it("leads to a note through its own words", () => {
    const note = {
      id: "1",
      text: "Books & films",
      updatedAt: "2026-12-29T10:00:00.000Z",
    };
    expect(rowOf("notes", note).href).toBe("/notes?search=Books+%26+films");
  });

  it("leads to the debts for a debt", () => {
    const account = {
      id: "1",
      name: "Ali",
      currency: "IRR" as const,
      archived: true,
    };
    const debt = rowOf("accounts", { ...account, type: "debt" });
    expect(debt.href).toBe("/finance/debts");
    expect(debt.details).toContain(messages.common.archived);
    expect(rowOf("accounts", { ...account, type: "bank" }).href).toBe(
      "/finance/accounts",
    );
  });
});
