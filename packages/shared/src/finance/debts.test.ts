import { describe, expect, it } from "vitest";
import { accountOptions, ownAccounts } from "./accounts";
import {
  debtStatus,
  debtTotals,
  installmentsSum,
  isOverpaid,
  lastInstallmentOn,
  needsAccountAmount,
  newDebtTransfer,
  nextInstallment,
  readInstallments,
  readNewDebt,
  readPayment,
  type InstallmentsInput,
  type NewDebtInput,
} from "./debts";
import type { PlannedTransaction } from "./planned";
import { toMoneyInput } from "./transaction-input";
import type { Account } from "./types";

const account = (id: string, change: Partial<Account> = {}): Account => ({
  id,
  name: `name-${id}`,
  type: "bank",
  currency: "IRR",
  openingBalance: 0,
  balance: 0,
  archived: false,
  ...change,
});
const debt = (balance: number, change: Partial<Account> = {}) =>
  account("debt", { type: "debt", balance, ...change });
const accounts = [account("bank"), account("usd", { currency: "USD" })];
const DAY = "2026-12-29";

describe("accounts and debts", () => {
  const all = [debt(5), ...accounts, account("old", { archived: true })];

  it("keeps debts out of the user's own accounts", () => {
    expect(ownAccounts(all).map(({ id }) => id)).toEqual(["bank", "usd"]);
    // One account is chosen at once, also next to debts.
    expect(toMoneyInput([debt(5), account("bank")]).accountId).toBe("bank");
  });

  it("offers debts last, with a label that is not only a name", () => {
    const options = accountOptions(all);
    expect(options.map(({ value }) => value)).toEqual([
      "bank",
      "usd",
      "old",
      "debt",
    ]);
    expect(options[0].label).toMatch(/^name-bank/);
    expect(options[3].label).toMatch(/: name-debt/);
  });
});

describe("debtTotals", () => {
  it("keeps the directions and the currencies apart", () => {
    expect(
      debtTotals([
        debt(100),
        debt(50),
        debt(-30),
        debt(0),
        debt(-7, { currency: "EUR" }),
        debt(999, { archived: true }),
        debt(0, { currency: "USD" }),
      ]),
    ).toEqual([
      { currency: "IRR", owedToUser: 150, owedByUser: 30 },
      { currency: "EUR", owedToUser: 0, owedByUser: 7 },
    ]);
  });

  it("names the direction from the balance", () => {
    expect([1, -1, 0].map((balance) => debtStatus(debt(balance)))).toEqual([
      "owedToUser",
      "owedByUser",
      "settled",
    ]);
  });
});

describe("nextInstallment", () => {
  const planned = (id: string, change: Partial<PlannedTransaction> = {}) => ({
    id,
    title: id,
    type: "transfer" as const,
    accountId: "bank",
    amount: 1,
    toAccountId: "debt",
    toAmount: 1,
    categoryId: null,
    startOn: DAY,
    recurrence: null,
    nextOn: DAY,
    reminders: [],
    ...change,
  });

  it("is the first open transfer from or to the debt", () => {
    const list = [
      planned("other", { toAccountId: "usd" }),
      planned("fee", {
        type: "expense",
        accountId: "debt",
        toAccountId: null,
      }),
      planned("incoming", { accountId: "debt", toAccountId: "bank" }),
      planned("later"),
      planned("finished", { nextOn: null }),
    ];
    expect(nextInstallment(debt(1), list)?.id).toBe("incoming");
    expect(nextInstallment(debt(1), list.slice(4))).toBeUndefined();
  });
});

describe("readPayment", () => {
  const read = (owed: Account, change = {}) =>
    readPayment(
      {
        accountId: "bank",
        amount: "20",
        accountAmount: "",
        occurredOn: DAY,
        ...change,
      },
      owed,
      accounts,
    );

  it("moves money into the debt when the user owes, and out of it otherwise", () => {
    expect(read(debt(-500)).body).toEqual({
      type: "transfer",
      accountId: "bank",
      toAccountId: "debt",
      amount: 200,
      occurredOn: DAY,
    });
    expect(read(debt(500)).body).toMatchObject({
      accountId: "debt",
      toAccountId: "bank",
      amount: 200,
    });
  });

  it("puts the two amounts of two currencies on the right sides", () => {
    const change = { accountId: "usd", accountAmount: "3" };
    expect(read(debt(-500), change).body).toMatchObject({
      accountId: "usd",
      amount: 300,
      toAmount: 200,
    });
    expect(read(debt(500), change).body).toMatchObject({
      toAccountId: "usd",
      amount: 200,
      toAmount: 300,
    });
    expect(read(debt(500), { accountId: "usd" }).errors).toHaveProperty(
      "accountAmount",
    );
  });

  it("asks for an account and an amount above zero", () => {
    const { errors, body } = read(debt(5), { accountId: "", amount: "0" });
    expect(Object.keys(errors)).toEqual(["accountId", "amount"]);
    expect(body).toBeUndefined();
  });

  it("notices when it is more than the rest", () => {
    expect(isOverpaid("50", debt(-500))).toBe(false);
    expect(isOverpaid("50.1", debt(-500))).toBe(true);
    expect(isOverpaid("", debt(-500))).toBe(false);
  });
});

describe("newDebtTransfer", () => {
  it("chooses the only account", () => {
    expect(newDebtTransfer(accounts, "5")).toMatchObject({
      accountId: "",
      amount: "5",
    });
    const only = newDebtTransfer(accounts.slice(1));
    expect(only.accountId).toBe("usd");
    expect(needsAccountAmount(only, "IRR", accounts)).toBe(true);
    expect(needsAccountAmount(only, "USD", accounts)).toBe(false);
  });
});

describe("readNewDebt", () => {
  const read = (change: Partial<NewDebtInput> = {}) =>
    readNewDebt(
      {
        name: "Friend",
        currency: "IRR",
        direction: "lent",
        moved: false,
        occurredOn: DAY,
        accountId: "",
        amount: "50",
        accountAmount: "",
        ...change,
      },
      accounts,
    );

  it("has an opening balance when it was owed before", () => {
    const fields = { name: "Friend", type: "debt", currency: "IRR" };
    expect(read().body).toEqual({ ...fields, openingBalance: 500 });
    expect(read({ direction: "borrowed" }).body).toEqual({
      ...fields,
      openingBalance: -500,
    });
  });

  it("has a transfer when the money moves now", () => {
    const { body } = read({ moved: true, accountId: "bank" });
    expect(body).toMatchObject({
      transfer: {
        direction: "lent",
        accountId: "bank",
        amount: 500,
        occurredOn: DAY,
      },
    });
    expect(body).not.toHaveProperty("openingBalance");
    expect(
      read({
        moved: true,
        direction: "borrowed",
        accountId: "usd",
        accountAmount: "1",
      }).body,
    ).toMatchObject({ transfer: { amount: 500, toAmount: 100 } });
  });

  it("asks for what is missing", () => {
    expect(Object.keys(read({ name: " ", amount: "" }).errors)).toEqual([
      "name",
      "amount",
    ]);
    expect(Object.keys(read({ moved: true }).errors)).toEqual(["accountId"]);
  });
});

describe("readInstallments", () => {
  const input = (change: Partial<InstallmentsInput> = {}) => ({
    title: "Loan",
    count: "3",
    startOn: DAY,
    reminders: [],
    accountId: "bank",
    amount: "10",
    accountAmount: "",
    ...change,
  });
  const read = (change?: Partial<InstallmentsInput>) =>
    readInstallments(input(change), debt(-300), accounts);

  it("repeats every Jalali month until the last one", () => {
    // 8 Dey, 8 Bahman, and 8 Esfand 1405. The digits can be Persian.
    expect(read({ count: "\u06f3" }).body).toEqual({
      type: "transfer",
      accountId: "bank",
      toAccountId: "debt",
      amount: 100,
      title: "Loan",
      startOn: DAY,
      recurrence: {
        frequency: "monthly",
        interval: 1,
        calendar: "jalali",
        until: "2027-02-27",
      },
      reminders: [],
    });
  });

  it("happens once when there is only one", () => {
    expect(read({ count: "1" }).body?.recurrence).toBeNull();
  });

  it("ends on the last day of a shorter month", () => {
    // From 31 Shahrivar 1405 to 30 Mehr, and to 29 Esfand.
    expect(lastInstallmentOn("2026-09-22", 2)).toBe("2026-10-22");
    expect(lastInstallmentOn("2026-09-22", 7)).toBe("2027-03-20");
    expect(lastInstallmentOn("2026-09-22", 13)).toBe("2027-09-22");
  });

  it("asks for a title and a whole number of installments", () => {
    for (const count of ["", "0", "2.5", "-1", "361", "x"]) {
      expect(Object.keys(read({ count }).errors)).toEqual(["count"]);
    }
    expect(Object.keys(read({ title: "" }).errors)).toEqual(["title"]);
  });

  it("adds the installments up", () => {
    expect(installmentsSum(input(), debt(-300))).toBe(300);
    expect(installmentsSum(input({ count: "" }), debt(-300))).toBeNull();
  });
});
