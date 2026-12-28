import { describe, expect, it } from "vitest";
import {
  dueSoon,
  formatPlannedDetails,
  readRecord,
  type OpenPlanned,
} from "./planned";
import type { Account, Currency } from "./types";
import messages from "../messages/fa.json";

const account = (id: string, currency: Currency): Account => ({
  id,
  name: `name-${id}`,
  type: "bank",
  currency,
  openingBalance: 0,
  balance: 0,
  archived: false,
});
const accounts = [
  account("a", "IRR"),
  account("b", "IRR"),
  account("usd", "USD"),
];
const planned = (change: Partial<OpenPlanned> = {}): OpenPlanned => ({
  id: "1",
  title: "Rent",
  type: "expense",
  accountId: "a",
  amount: 1000,
  toAccountId: null,
  toAmount: null,
  categoryId: null,
  startOn: "2026-12-26",
  recurrence: null,
  nextOn: "2026-12-26",
  reminders: [],
  ...change,
});

describe("dueSoon", () => {
  it("has overdue ones and those of seven days, but no finished ones", () => {
    const list = [
      planned({ id: "overdue", nextOn: "2026-01-01" }),
      planned({ id: "last day", nextOn: "2027-01-04" }),
      planned({ id: "later", nextOn: "2027-01-05" }),
      { ...planned({ id: "finished" }), nextOn: null },
    ];
    expect(dueSoon(list, "2026-12-29").map(({ id }) => id)).toEqual([
      "overdue",
      "last day",
    ]);
  });
});

describe("formatPlannedDetails", () => {
  it("names both accounts of a transfer", () => {
    const text = formatPlannedDetails(planned({ toAccountId: "b" }), accounts);
    expect(text).toContain("name-a");
    expect(text).toContain("name-b");
  });

  it("tells when the plan is over", () => {
    const text = formatPlannedDetails({ ...planned(), nextOn: null }, accounts);
    expect(text).toBe(`${messages.planned.finished} \u00b7 name-a`);
  });
});

describe("readRecord", () => {
  const input = { amount: "150", toAmount: "", occurredOn: "2026-12-29" };

  it("reads the amount in the stored unit", () => {
    expect(readRecord(input, planned(), accounts).body).toEqual({
      dueOn: "2026-12-26",
      occurredOn: "2026-12-29",
      amount: 1500,
    });
  });

  it("asks for an amount above zero", () => {
    for (const amount of ["", "0", "-5"]) {
      const { errors } = readRecord({ ...input, amount }, planned(), accounts);
      expect(Object.keys(errors)).toEqual(["amount"]);
    }
  });

  it("asks for a second amount only between two currencies", () => {
    const same = planned({ type: "transfer", toAccountId: "b" });
    expect(readRecord(input, same, accounts).body).not.toHaveProperty(
      "toAmount",
    );
    const other = { ...same, toAccountId: "usd" };
    expect(Object.keys(readRecord(input, other, accounts).errors)).toEqual([
      "toAmount",
    ]);
    expect(
      readRecord({ ...input, toAmount: "2" }, other, accounts).body,
    ).toMatchObject({ toAmount: 200 });
  });
});
