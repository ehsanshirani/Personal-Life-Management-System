import { describe, expect, it } from "vitest";
import type { Account } from "../finance/types";
import messages from "../messages/fa.json";
import { describeCapture } from "./describe";
import { hasOtherCurrency, toEventInput, toTransactionInput } from "./prefill";
import type { Capture } from "./types";

const today = "2027-01-01";
const capture: Capture = {
  kind: "expense",
  title: "x",
  date: null,
  time: null,
  amount: { minor: 25_000_000, currency: "IRR" },
  accountId: null,
  categoryId: null,
};
const account = (id: string, currency: Account["currency"]): Account => ({
  id,
  name: id,
  currency,
  type: "bank",
  openingBalance: 0,
  balance: 0,
  archived: false,
});
const rial = account("rial", "IRR");
const dollar = account("dollar", "USD");
const cash = account("cash", "IRR");

describe("toTransactionInput", () => {
  it("fills in the form", () => {
    expect(
      toTransactionInput(
        { ...capture, kind: "income", date: "2026-12-31", categoryId: "c" },
        [rial],
        today,
      ),
    ).toEqual({
      type: "income",
      accountId: "rial",
      toAccountId: "",
      categoryId: "c",
      amount: "2500000",
      toAmount: "",
      occurredOn: "2026-12-31",
      description: "x",
    });
  });

  it("uses today and the only account of the currency", () => {
    expect(toTransactionInput(capture, [dollar, rial], today)).toMatchObject({
      accountId: "rial",
      occurredOn: today,
    });
  });

  it("leaves the account open when several are possible", () => {
    expect(toTransactionInput(capture, [rial, cash], today)).toMatchObject({
      accountId: "",
      amount: "2500000",
    });
  });

  it("does not put dollars into an account of tomans", () => {
    const dollars: Capture = {
      ...capture,
      accountId: "rial",
      amount: { minor: 2_000, currency: "USD" },
    };
    expect(hasOtherCurrency(dollars, [rial, dollar])).toBe(true);
    expect(toTransactionInput(dollars, [rial, dollar], today)).toMatchObject({
      accountId: "rial",
      amount: "",
    });
    expect(hasOtherCurrency(capture, [rial, dollar])).toBe(false);
  });
});

describe("toEventInput", () => {
  it("takes the whole day without a time", () => {
    expect(toEventInput(capture, today)).toEqual({
      title: "x",
      startOn: today,
      endOn: today,
      time: null,
    });
  });

  it.each([
    ["17:30", "18:30", "2027-01-20"],
    ["23:00", "00:00", "2027-01-21"],
    ["23:45", "00:45", "2027-01-21"],
  ])("takes one hour from %s", (time, end, endOn) => {
    expect(
      toEventInput({ ...capture, date: "2027-01-20", time }, today),
    ).toMatchObject({
      startOn: "2027-01-20",
      endOn,
      time: { start: time, end },
    });
  });
});

describe("describeCapture", () => {
  const context = { today, accounts: [rial], categories: [] };
  it("says what is understood, with today where the form uses it", () => {
    expect(describeCapture({ ...capture, accountId: "rial" }, context)).toEqual(
      [
        messages.transactions.types.expense,
        `\u06f2\u066c\u06f5\u06f0\u06f0\u066c\u06f0\u06f0\u06f0 ${messages.currency.IRR}`,
        messages.calendar.today,
        "rial",
      ],
    );
  });

  it("says that the amount of a transaction is open", () => {
    expect(describeCapture({ ...capture, amount: null }, context)).toContain(
      messages.capture.noAmount,
    );
  });

  it("says no day for a task without one", () => {
    expect(
      describeCapture({ ...capture, kind: "task", amount: null }, context),
    ).toEqual([messages.agenda.kinds.task]);
  });
});
