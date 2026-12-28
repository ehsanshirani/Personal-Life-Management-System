import { describe, expect, it } from "vitest";
import {
  needsToAmount,
  readTransaction,
  type TransactionInput,
} from "./transaction-input";
import type { Account, Currency } from "./types";

const account = (id: string, currency: Currency): Account => ({
  id,
  name: id,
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
const input = (change: Partial<TransactionInput> = {}): TransactionInput => ({
  type: "expense",
  accountId: "a",
  toAccountId: "",
  categoryId: "",
  amount: "1500",
  toAmount: "",
  occurredOn: "2026-12-28",
  description: "",
  ...change,
});
const errorsOf = (change: Partial<TransactionInput>) =>
  Object.keys(readTransaction(input(change), accounts).errors);

describe("readTransaction", () => {
  it("reads an expense in the stored unit", () => {
    expect(readTransaction(input(), accounts).body).toEqual({
      type: "expense",
      accountId: "a",
      amount: 15_000,
      categoryId: null,
      occurredOn: "2026-12-28",
      description: "",
    });
  });

  it("asks for an account and an amount above zero", () => {
    expect(errorsOf({ accountId: "", amount: "" })).toEqual([
      "accountId",
      "amount",
    ]);
    expect(errorsOf({ amount: "0" })).toEqual(["amount"]);
    expect(errorsOf({ amount: "-5" })).toEqual(["amount"]);
  });

  it("needs two different accounts for a transfer", () => {
    expect(errorsOf({ type: "transfer" })).toEqual(["toAccountId"]);
    expect(errorsOf({ type: "transfer", toAccountId: "a" })).toEqual([
      "toAccountId",
    ]);
  });

  it("sends a second amount only between two currencies", () => {
    const same = input({ type: "transfer", toAccountId: "b", toAmount: "9" });
    expect(needsToAmount(same, accounts)).toBe(false);
    expect(readTransaction(same, accounts).body).not.toHaveProperty("toAmount");
    expect(readTransaction(same, accounts).body).not.toHaveProperty(
      "categoryId",
    );

    const other = { ...same, toAccountId: "usd" };
    expect(readTransaction(other, accounts).body).toMatchObject({
      toAmount: 900,
    });
    expect(errorsOf({ ...other, toAmount: "" })).toEqual(["toAmount"]);
  });
});
