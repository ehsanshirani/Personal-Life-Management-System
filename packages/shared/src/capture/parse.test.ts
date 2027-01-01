import { describe, expect, it } from "vitest";
import type { Account, Category } from "../finance/types";
import messages from "../messages/fa.json";
import { parseCapture } from "./parse";
import { CAPTURE_KINDS, type Capture, type CaptureContext } from "./types";

const account = (
  id: string,
  name: string,
  currency: Account["currency"] = "IRR",
): Account => ({
  id,
  name,
  currency,
  type: "bank",
  openingBalance: 0,
  balance: 0,
  archived: false,
});
const category = (
  id: string,
  name: string,
  kind: Category["kind"] = "expense",
): Category => ({ id, name, kind, archived: false });

/** Friday, 11 Dey 1405. */
const today = "2027-01-01";
const context: CaptureContext = {
  today,
  accounts: [
    account("melat", "\u0628\u0627\u0646\u06a9 \u0645\u0644\u062a"),
    account("cash", "\u0646\u0642\u062f\u06cc"),
    account(
      "dollars",
      "\u062d\u0633\u0627\u0628 \u062f\u0644\u0627\u0631\u06cc",
      "USD",
    ),
  ],
  categories: [
    category("clothes", "\u0644\u0628\u0627\u0633"),
    category("transport", "\u062d\u0645\u0644\u200c\u0648\u0646\u0642\u0644"),
    category("books", "\u06a9\u062a\u0627\u0628\u200c\u0647\u0627"),
    category("car", "\u0628\u06cc\u0645\u0647 \u0645\u0627\u0634\u06cc\u0646"),
    category("life", "\u0628\u06cc\u0645\u0647 \u0639\u0645\u0631"),
    category("mother", "\u0645\u0627\u062f\u0631"),
    category("salary", "\u062d\u0642\u0648\u0642", "income"),
  ],
};
const nothing = {
  date: null,
  time: null,
  amount: null,
  accountId: null,
  categoryId: null,
};

// What the sentences say is in English beside them.
const sentences: [string, string, Partial<Capture>][] = [
  [
    "I spent 2 million tomans on clothes.",
    "\u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646 \u0628\u0631\u0627\u06cc \u0644\u0628\u0627\u0633 \u062e\u0631\u062c \u06a9\u0631\u062f\u0645",
    {
      kind: "expense",
      title: "\u0644\u0628\u0627\u0633",
      amount: { minor: 20_000_000, currency: "IRR" },
      categoryId: "clothes",
    },
  ],
  [
    "The same in another order.",
    "\u0628\u0631\u0627\u06cc \u0644\u0628\u0627\u0633 \u062e\u0631\u062c \u06a9\u0631\u062f\u0645 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title: "\u0644\u0628\u0627\u0633",
      amount: { minor: 20_000_000, currency: "IRR" },
      categoryId: "clothes",
    },
  ],
  [
    "Renew the car insurance on the 10th of Bahman.",
    "\u06f1\u06f0 \u0628\u0647\u0645\u0646 \u0628\u06cc\u0645\u0647\u0654 \u0645\u0627\u0634\u06cc\u0646 \u0631\u0627 \u062a\u0645\u062f\u06cc\u062f \u06a9\u0646",
    {
      kind: "task",
      title:
        "\u0628\u06cc\u0645\u0647\u0654 \u0645\u0627\u0634\u06cc\u0646 \u0631\u0627 \u062a\u0645\u062f\u06cc\u062f \u06a9\u0646",
      date: "2027-01-30",
    },
  ],
  [
    "The same with the day in words, at the end.",
    "\u0628\u06cc\u0645\u0647\u0654 \u0645\u0627\u0634\u06cc\u0646 \u0631\u0627 \u062a\u0645\u062f\u06cc\u062f \u06a9\u0646 \u062f\u0647\u0645 \u0628\u0647\u0645\u0646",
    {
      kind: "task",
      title:
        "\u0628\u06cc\u0645\u0647\u0654 \u0645\u0627\u0634\u06cc\u0646 \u0631\u0627 \u062a\u0645\u062f\u06cc\u062f \u06a9\u0646",
      date: "2027-01-30",
    },
  ],
  [
    "Complete the project report tomorrow.",
    "\u0641\u0631\u062f\u0627 \u06af\u0632\u0627\u0631\u0634 \u067e\u0631\u0648\u0698\u0647 \u0631\u0627 \u062a\u06a9\u0645\u06cc\u0644 \u06a9\u0646",
    {
      kind: "task",
      title:
        "\u06af\u0632\u0627\u0631\u0634 \u067e\u0631\u0648\u0698\u0647 \u0631\u0627 \u062a\u06a9\u0645\u06cc\u0644 \u06a9\u0646",
      date: "2027-01-02",
    },
  ],
  [
    "1.5 million tomans of rent.",
    "\u06f1.\u06f5 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646 \u06a9\u0631\u0627\u06cc\u0647 \u062f\u0627\u062f\u0645",
    {
      kind: "expense",
      title: "\u06a9\u0631\u0627\u06cc\u0647",
      amount: { minor: 15_000_000, currency: "IRR" },
    },
  ],
  [
    "1/5 million is 1.5 million.",
    "\u06f1/\u06f5 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u0644\u0628\u0627\u0633 \u062e\u0631\u06cc\u062f\u0645",
    {
      kind: "expense",
      title: "\u0644\u0628\u0627\u0633",
      amount: { minor: 15_000_000, currency: "IRR" },
      categoryId: "clothes",
    },
  ],
  [
    "Two and a half million of salary.",
    "\u062f\u0648 \u0648 \u0646\u06cc\u0645 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062d\u0642\u0648\u0642 \u06af\u0631\u0641\u062a\u0645",
    {
      kind: "income",
      title: "\u062d\u0642\u0648\u0642",
      amount: { minor: 25_000_000, currency: "IRR" },
      categoryId: "salary",
    },
  ],
  [
    "One million and a half.",
    "\u06cc\u06a9 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u0648 \u0646\u06cc\u0645 \u062e\u0631\u062c \u062a\u0639\u0645\u06cc\u0631",
    {
      kind: "expense",
      title: "\u062e\u0631\u062c \u062a\u0639\u0645\u06cc\u0631",
      amount: { minor: 15_000_000, currency: "IRR" },
    },
  ],
  [
    "Half a million.",
    "\u0646\u06cc\u0645 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646 \u062a\u0627\u06a9\u0633\u06cc",
    {
      kind: "expense",
      title: "\u062a\u0627\u06a9\u0633\u06cc",
      amount: { minor: 5_000_000, currency: "IRR" },
    },
  ],
  [
    "2 million and 500 thousand from the account Melat.",
    "\u0646\u0627\u0646 \u062e\u0631\u06cc\u062f\u0645 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u0648 \u06f5\u06f0\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646 \u0627\u0632 \u06a9\u0627\u0631\u062a \u0645\u0644\u062a",
    {
      kind: "expense",
      title: "\u0646\u0627\u0646",
      amount: { minor: 25_000_000, currency: "IRR" },
      accountId: "melat",
    },
  ],
  [
    "2 million, and then 3 loaves.",
    "2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u0648 3 \u0646\u0627\u0646 \u062e\u0631\u06cc\u062f\u0645",
    {
      kind: "expense",
      title: "3 \u0646\u0627\u0646",
      amount: { minor: 20_000_000, currency: "IRR" },
    },
  ],
  [
    "Buy 3 loaves.",
    "\u06f3 \u0646\u0627\u0646 \u0628\u062e\u0631",
    { kind: "task", title: "\u06f3 \u0646\u0627\u0646 \u0628\u062e\u0631" },
  ],
  [
    "Three loaves and a bare amount.",
    "\u06f3 \u0646\u0627\u0646 \u062e\u0631\u06cc\u062f\u0645 \u06f4\u06f5\u06f0\u06f0\u06f0",
    {
      kind: "expense",
      title: "\u06f3 \u0646\u0627\u0646",
      amount: { minor: 450_000, currency: "IRR" },
    },
  ],
  [
    "Written as one word.",
    "\u067e\u0627\u0646\u0635\u062f\u0647\u0632\u0627\u0631\u062a\u0648\u0645\u0627\u0646 \u06a9\u062a\u0627\u0628 \u062e\u0631\u06cc\u062f\u0645",
    {
      kind: "expense",
      title: "\u06a9\u062a\u0627\u0628",
      amount: { minor: 5_000_000, currency: "IRR" },
      categoryId: "books",
    },
  ],
  [
    "Rial, and a category with half-spaces.",
    "\u06f5\u06f0\u06f0\u0647\u0632\u0627\u0631 \u0631\u06cc\u0627\u0644 \u062d\u0645\u0644 \u0648 \u0646\u0642\u0644",
    {
      kind: "expense",
      title: "\u062d\u0645\u0644 \u0648 \u0646\u0642\u0644",
      amount: { minor: 500_000, currency: "IRR" },
      categoryId: "transport",
    },
  ],
  [
    "Arabic digits and separators.",
    "\u0646\u0627\u0647\u0627\u0631 \u0662\u0665\u0660\u066c\u0660\u0660\u0660 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title: "\u0646\u0627\u0647\u0627\u0631",
      amount: { minor: 2_500_000, currency: "IRR" },
    },
  ],
  [
    "Persian and Latin digits together.",
    "\u0646\u0627\u0647\u0627\u0631 \u06f25\u06f0,000 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title: "\u0646\u0627\u0647\u0627\u0631",
      amount: { minor: 2_500_000, currency: "IRR" },
    },
  ],
  [
    "Hundreds in words.",
    "\u06a9\u062a \u062e\u0631\u06cc\u062f\u0645 \u062f\u0648 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u0648 \u0633\u06cc\u0635\u062f \u0648 \u067e\u0646\u062c\u0627\u0647 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title: "\u06a9\u062a",
      amount: { minor: 23_500_000, currency: "IRR" },
    },
  ],
  [
    'One thousand without "one".',
    "\u0647\u0632\u0627\u0631 \u0648 \u067e\u0627\u0646\u0635\u062f \u062a\u0648\u0645\u0627\u0646 \u0646\u0627\u0646",
    {
      kind: "expense",
      title: "\u0646\u0627\u0646",
      amount: { minor: 15_000, currency: "IRR" },
    },
  ],
  [
    "A separated number is an amount.",
    "\u06a9\u062a \u06f1\u066c\u06f2\u06f5\u06f0\u066c\u06f0\u06f0\u06f0",
    {
      kind: "expense",
      title: "\u06a9\u062a",
      amount: { minor: 12_500_000, currency: "IRR" },
    },
  ],
  [
    "Dollars with a sign in front.",
    "$20.5 \u06a9\u062a\u0627\u0628 \u062e\u0631\u06cc\u062f\u0645",
    {
      kind: "expense",
      title: "\u06a9\u062a\u0627\u0628",
      amount: { minor: 2_050, currency: "USD" },
      categoryId: "books",
    },
  ],
  [
    "Euros.",
    "\u06f3\u06f0 \u06cc\u0648\u0631\u0648 \u06a9\u062a\u0627\u0628 \u062e\u0631\u06cc\u062f\u0645",
    {
      kind: "expense",
      title: "\u06a9\u062a\u0627\u0628",
      amount: { minor: 3_000, currency: "EUR" },
      categoryId: "books",
    },
  ],
  [
    "The bill of 200 thousand is still to be paid.",
    "\u0642\u0628\u0636 \u06f2\u06f0\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646\u06cc \u0631\u0627 \u0641\u0631\u062f\u0627 \u067e\u0631\u062f\u0627\u062e\u062a \u06a9\u0646",
    {
      kind: "task",
      title:
        "\u0642\u0628\u0636 \u06f2\u06f0\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646\u06cc \u0631\u0627 \u067e\u0631\u062f\u0627\u062e\u062a \u06a9\u0646",
      date: "2027-01-02",
    },
  ],
  [
    "Pay the bill tomorrow.",
    "\u0642\u0628\u0636 \u0631\u0627 \u0641\u0631\u062f\u0627 \u067e\u0631\u062f\u0627\u062e\u062a \u06a9\u0646",
    {
      kind: "task",
      title:
        "\u0642\u0628\u0636 \u0631\u0627 \u067e\u0631\u062f\u0627\u062e\u062a \u06a9\u0646",
      date: "2027-01-02",
    },
  ],
  [
    "Spending without an amount.",
    "\u062f\u06cc\u0631\u0648\u0632 \u0644\u0628\u0627\u0633 \u062e\u0631\u06cc\u062f\u0645",
    {
      kind: "task",
      title: "\u0644\u0628\u0627\u0633 \u062e\u0631\u06cc\u062f\u0645",
      date: "2026-12-31",
    },
  ],
  [
    "An instalment of the next 10 Bahman, not of eleven months ago.",
    "\u0642\u0633\u0637 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u06f1\u06f0 \u0628\u0647\u0645\u0646",
    {
      kind: "task",
      title: "\u0642\u0633\u0637 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646",
      date: "2027-01-30",
    },
  ],
  [
    "A past transaction on the last 10 Azar.",
    "\u0642\u0633\u0637 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u06f1\u06f0 \u0622\u0630\u0631",
    {
      kind: "expense",
      title: "\u0642\u0633\u0637",
      date: "2026-12-01",
      amount: { minor: 20_000_000, currency: "IRR" },
    },
  ],
  [
    "A ticket for 10 Bahman that is bought already.",
    "\u0628\u0644\u06cc\u062a \u06f1\u06f0 \u0628\u0647\u0645\u0646 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062e\u0631\u06cc\u062f\u0645",
    {
      kind: "expense",
      title: "\u0628\u0644\u06cc\u062a \u06f1\u06f0 \u0628\u0647\u0645\u0646",
      date: null,
      amount: { minor: 20_000_000, currency: "IRR" },
    },
  ],
  [
    "An amount of tomorrow is not spent yet.",
    "\u0642\u0633\u0637 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u0641\u0631\u062f\u0627",
    {
      kind: "task",
      title: "\u0642\u0633\u0637 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646",
      date: "2027-01-02",
    },
  ],
  [
    "The salary came to the account Melat.",
    "\u062d\u0642\u0648\u0642 \u06f5\u06f0 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646 \u0648\u0627\u0631\u06cc\u0632 \u0634\u062f \u0628\u0647 \u062d\u0633\u0627\u0628 \u0645\u0644\u062a",
    {
      kind: "income",
      title: "\u062d\u0642\u0648\u0642",
      amount: { minor: 500_000_000, currency: "IRR" },
      accountId: "melat",
      categoryId: "salary",
    },
  ],
  [
    "Meeting on Saturday at 5.",
    "\u062c\u0644\u0633\u0647 \u0634\u0646\u0628\u0647 \u0633\u0627\u0639\u062a \u06f5",
    {
      kind: "event",
      title: "\u062c\u0644\u0633\u0647",
      date: "2027-01-02",
      time: "17:00",
    },
  ],
  [
    "Time and weekday first.",
    "\u0633\u0627\u0639\u062a \u06f5 \u0634\u0646\u0628\u0647 \u062c\u0644\u0633\u0647 \u0628\u0627 \u0639\u0644\u06cc",
    {
      kind: "event",
      title: "\u062c\u0644\u0633\u0647 \u0628\u0627 \u0639\u0644\u06cc",
      date: "2027-01-02",
      time: "17:00",
    },
  ],
  [
    "A digital time.",
    "\u062c\u0644\u0633\u0647 \u0633\u0647\u200c\u0634\u0646\u0628\u0647 \u06f1\u06f7:\u06f3\u06f0 \u0628\u0627 \u0639\u0644\u06cc",
    {
      kind: "event",
      title: "\u062c\u0644\u0633\u0647 \u0628\u0627 \u0639\u0644\u06cc",
      date: "2027-01-05",
      time: "17:30",
    },
  ],
  [
    "Half past five in the afternoon, weekday with a space.",
    "\u062c\u0644\u0633\u0647 \u067e\u0646\u062c \u0634\u0646\u0628\u0647 \u0633\u0627\u0639\u062a \u067e\u0646\u062c \u0648 \u0646\u06cc\u0645 \u0639\u0635\u0631",
    {
      kind: "event",
      title: "\u062c\u0644\u0633\u0647",
      date: "2027-01-07",
      time: "17:30",
    },
  ],
  [
    "Half past eight, next Saturday.",
    "\u0634\u0646\u0628\u0647 \u0622\u06cc\u0646\u062f\u0647 \u0633\u0627\u0639\u062a \u0647\u0634\u062a \u0648 \u0646\u06cc\u0645 \u062f\u06a9\u062a\u0631",
    {
      kind: "event",
      title: "\u062f\u06a9\u062a\u0631",
      date: "2027-01-02",
      time: "08:30",
    },
  ],
  [
    "A quarter to six.",
    "\u06cc\u06a9 \u0631\u0628\u0639 \u0628\u0647 \u0634\u0634 \u06a9\u0644\u0627\u0633",
    { kind: "event", title: "\u06a9\u0644\u0627\u0633", time: "17:45" },
  ],
  [
    "10 minutes to 8.",
    "\u062c\u0644\u0633\u0647 \u06f1\u06f0 \u062f\u0642\u06cc\u0642\u0647 \u0628\u0647 \u06f8",
    { kind: "event", title: "\u062c\u0644\u0633\u0647", time: "07:50" },
  ],
  [
    "17 hours and 20 minutes.",
    "\u0633\u0627\u0639\u062a \u06f1\u06f7 \u0648 \u06f2\u06f0 \u062f\u0642\u06cc\u0642\u0647 \u062c\u0644\u0633\u0647",
    { kind: "event", title: "\u062c\u0644\u0633\u0647", time: "17:20" },
  ],
  [
    "The part of the day is apart from the hour.",
    "\u0641\u0631\u062f\u0627 \u0639\u0635\u0631 \u062c\u0644\u0633\u0647 \u0633\u0627\u0639\u062a \u06f6",
    {
      kind: "event",
      title: "\u062c\u0644\u0633\u0647",
      date: "2027-01-02",
      time: "18:00",
    },
  ],
  [
    "1 at noon.",
    "\u06f1 \u0638\u0647\u0631 \u0646\u0627\u0647\u0627\u0631 \u0628\u0627 \u0639\u0644\u06cc",
    {
      kind: "event",
      title: "\u0646\u0627\u0647\u0627\u0631 \u0628\u0627 \u0639\u0644\u06cc",
      time: "13:00",
    },
  ],
  [
    "Party tomorrow night.",
    "\u0645\u0647\u0645\u0627\u0646\u06cc \u0641\u0631\u062f\u0627 \u0634\u0628",
    {
      kind: "event",
      title: "\u0645\u0647\u0645\u0627\u0646\u06cc",
      date: "2027-01-02",
      time: "20:00",
    },
  ],
  [
    "Midnight of tonight belongs to tomorrow.",
    "\u0627\u0645\u0634\u0628 \u0633\u0627\u0639\u062a \u06f1\u06f2 \u0645\u0647\u0645\u0627\u0646\u06cc",
    {
      kind: "event",
      title: "\u0645\u0647\u0645\u0627\u0646\u06cc",
      date: "2027-01-02",
      time: "00:00",
    },
  ],
  [
    "Meeting tomorrow morning.",
    "\u062c\u0644\u0633\u0647 \u0641\u0631\u062f\u0627 \u0635\u0628\u062d",
    {
      kind: "event",
      title: "\u062c\u0644\u0633\u0647",
      date: "2027-01-02",
      time: "09:00",
    },
  ],
  [
    "A task keeps what it has no field for.",
    "\u0641\u0631\u062f\u0627 \u0638\u0647\u0631 \u0646\u0627\u0647\u0627\u0631 \u0628\u0627 \u0639\u0644\u06cc",
    {
      kind: "task",
      title:
        "\u0638\u0647\u0631 \u0646\u0627\u0647\u0627\u0631 \u0628\u0627 \u0639\u0644\u06cc",
      date: "2027-01-02",
    },
  ],
  [
    "Tonight, as a task.",
    "\u0627\u0645\u0634\u0628 \u0628\u0647 \u0639\u0644\u06cc \u0632\u0646\u06af \u0628\u0632\u0646",
    {
      kind: "task",
      title:
        "\u0627\u0645\u0634\u0628 \u0628\u0647 \u0639\u0644\u06cc \u0632\u0646\u06af \u0628\u0632\u0646",
      date: "2027-01-01",
    },
  ],
  [
    "Last night.",
    "\u062f\u06cc\u0634\u0628 \u0634\u0627\u0645 \u06f5\u06f0\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title: "\u0634\u0627\u0645",
      date: "2026-12-31",
      amount: { minor: 5_000_000, currency: "IRR" },
    },
  ],
  [
    '"To me" has the letters of Bahman.',
    "\u0633\u0627\u0639\u062a \u06f1\u06f0 \u0628\u0647 \u0645\u0646 \u0632\u0646\u06af \u0628\u0632\u0646",
    {
      kind: "event",
      title: "\u0628\u0647 \u0645\u0646 \u0632\u0646\u06af \u0628\u0632\u0646",
      time: "10:00",
    },
  ],
  [
    "Saturday of next week.",
    "\u0634\u0646\u0628\u0647 \u0647\u0641\u062a\u0647 \u0628\u0639\u062f \u062c\u0644\u0633\u0647",
    { kind: "event", title: "\u062c\u0644\u0633\u0647", date: "2027-01-02" },
  ],
  [
    "On Saturdays.",
    "\u0634\u0646\u0628\u0647\u200c\u0647\u0627 \u0648\u0631\u0632\u0634",
    {
      kind: "task",
      title:
        "\u0634\u0646\u0628\u0647\u200c\u0647\u0627 \u0648\u0631\u0632\u0634",
    },
  ],
  [
    "Every Saturday.",
    "\u0647\u0631 \u0634\u0646\u0628\u0647 \u0648\u0631\u0632\u0634 \u06a9\u0646",
    {
      kind: "task",
      title:
        "\u0647\u0631 \u0634\u0646\u0628\u0647 \u0648\u0631\u0632\u0634 \u06a9\u0646",
    },
  ],
  [
    "Last Saturday, because it is spent.",
    "\u0634\u0646\u0628\u0647 \u0646\u0627\u0647\u0627\u0631 \u062e\u0631\u06cc\u062f\u0645 \u06f2\u06f0\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title: "\u0646\u0627\u0647\u0627\u0631",
      date: "2026-12-26",
      amount: { minor: 2_000_000, currency: "IRR" },
    },
  ],
  [
    "In 3 days.",
    "\u06f3 \u0631\u0648\u0632 \u062f\u06cc\u06af\u0631 \u06af\u0632\u0627\u0631\u0634 \u0631\u0627 \u0628\u0641\u0631\u0633\u062a",
    {
      kind: "task",
      title:
        "\u06af\u0632\u0627\u0631\u0634 \u0631\u0627 \u0628\u0641\u0631\u0633\u062a",
      date: "2027-01-04",
    },
  ],
  [
    "In two weeks.",
    "\u062f\u0648 \u0647\u0641\u062a\u0647 \u062f\u06cc\u06af\u0647 \u0645\u0627\u0634\u06cc\u0646 \u0631\u0627 \u0633\u0631\u0648\u06cc\u0633 \u06a9\u0646",
    {
      kind: "task",
      title:
        "\u0645\u0627\u0634\u06cc\u0646 \u0631\u0627 \u0633\u0631\u0648\u06cc\u0633 \u06a9\u0646",
      date: "2027-01-15",
    },
  ],
  [
    "Next week, with an ending.",
    "\u0647\u0641\u062a\u0647\u200c\u06cc \u0628\u0639\u062f \u0645\u0627\u0634\u06cc\u0646 \u0631\u0627 \u0633\u0631\u0648\u06cc\u0633 \u06a9\u0646",
    {
      kind: "task",
      title:
        "\u0645\u0627\u0634\u06cc\u0646 \u0631\u0627 \u0633\u0631\u0648\u06cc\u0633 \u06a9\u0646",
      date: "2027-01-08",
    },
  ],
  [
    "3 days after the holiday.",
    "\u06f3 \u0631\u0648\u0632 \u0628\u0639\u062f \u0627\u0632 \u0639\u06cc\u062f \u0633\u0641\u0631",
    {
      kind: "task",
      title:
        "\u06f3 \u0631\u0648\u0632 \u0628\u0639\u062f \u0627\u0632 \u0639\u06cc\u062f \u0633\u0641\u0631",
    },
  ],
  [
    "The day after tomorrow.",
    "\u067e\u0633\u200c\u0641\u0631\u062f\u0627 \u06a9\u062a\u0627\u0628 \u0631\u0627 \u067e\u0633 \u0628\u062f\u0647",
    {
      kind: "task",
      title:
        "\u06a9\u062a\u0627\u0628 \u0631\u0627 \u067e\u0633 \u0628\u062f\u0647",
      date: "2027-01-03",
    },
  ],
  [
    "The day before yesterday.",
    "\u067e\u0631\u06cc\u0631\u0648\u0632 \u062a\u0627\u06a9\u0633\u06cc \u06f8\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title: "\u062a\u0627\u06a9\u0633\u06cc",
      date: "2026-12-30",
      amount: { minor: 800_000, currency: "IRR" },
    },
  ],
  [
    "31 Mehr does not exist.",
    "\u06f3\u06f1 \u0645\u0647\u0631 \u0628\u06cc\u0645\u0647 \u0631\u0627 \u0628\u062f\u0647",
    {
      kind: "task",
      title:
        "\u06f3\u06f1 \u0645\u0647\u0631 \u0628\u06cc\u0645\u0647 \u0631\u0627 \u0628\u062f\u0647",
    },
  ],
  [
    "30 Esfand exists only in a leap year.",
    "\u06f3\u06f0 \u0627\u0633\u0641\u0646\u062f \u062c\u0634\u0646",
    { kind: "task", title: "\u062c\u0634\u0646", date: "2030-03-20" },
  ],
  [
    "The twenty-fifth in words.",
    "\u0628\u06cc\u0633\u062a \u0648 \u067e\u0646\u062c\u0645 \u0627\u0633\u0641\u0646\u062f \u0645\u0627\u0644\u06cc\u0627\u062a \u0631\u0627 \u0628\u062f\u0647",
    {
      kind: "task",
      title:
        "\u0645\u0627\u0644\u06cc\u0627\u062a \u0631\u0627 \u0628\u062f\u0647",
      date: "2027-03-16",
    },
  ],
  [
    "With a year.",
    "\u06f1\u06f0 \u0628\u0647\u0645\u0646 \u06f1\u06f4\u06f0\u06f6 \u067e\u0627\u0633\u067e\u0648\u0631\u062a",
    {
      kind: "task",
      title: "\u067e\u0627\u0633\u067e\u0648\u0631\u062a",
      date: "2028-01-30",
    },
  ],
  [
    "In numbers.",
    "\u06f1\u06f4\u06f0\u06f5/\u06f1\u06f1/\u06f1\u06f0 \u0628\u06cc\u0645\u0647",
    { kind: "task", title: "\u0628\u06cc\u0645\u0647", date: "2027-01-30" },
  ],
  [
    "Month and day in numbers.",
    "\u06f1\u06f1/\u06f1\u06f0 \u0628\u06cc\u0645\u0647 \u0631\u0627 \u062a\u0645\u062f\u06cc\u062f \u06a9\u0646",
    {
      kind: "task",
      title:
        "\u0628\u06cc\u0645\u0647 \u0631\u0627 \u062a\u0645\u062f\u06cc\u062f \u06a9\u0646",
      date: "2027-01-30",
    },
  ],
  [
    "An impossible month in numbers.",
    "\u06f1\u06f4\u06f0\u06f5/\u06f1\u06f3/\u06f1\u06f0 \u0628\u06cc\u0645\u0647",
    {
      kind: "task",
      title:
        "\u06f1\u06f4\u06f0\u06f5/\u06f1\u06f3/\u06f1\u06f0 \u0628\u06cc\u0645\u0647",
    },
  ],
  [
    "Until the 10th.",
    "\u062a\u0627 \u062f\u0647\u0645 \u06af\u0632\u0627\u0631\u0634 \u0631\u0627 \u062a\u062d\u0648\u06cc\u0644 \u0628\u062f\u0647",
    {
      kind: "task",
      title:
        "\u06af\u0632\u0627\u0631\u0634 \u0631\u0627 \u062a\u062d\u0648\u06cc\u0644 \u0628\u062f\u0647",
      date: "2027-01-30",
    },
  ],
  [
    "The 15th is still in this month.",
    "\u06f1\u06f5\u0627\u0645 \u0627\u062c\u0627\u0631\u0647 \u0631\u0627 \u0628\u062f\u0647",
    {
      kind: "task",
      title: "\u0627\u062c\u0627\u0631\u0647 \u0631\u0627 \u0628\u062f\u0647",
      date: "2027-01-05",
    },
  ],
  [
    "The third floor.",
    "\u0637\u0628\u0642\u0647 \u0633\u0648\u0645 \u0631\u0627 \u062a\u0645\u06cc\u0632 \u06a9\u0646",
    {
      kind: "task",
      title:
        "\u0637\u0628\u0642\u0647 \u0633\u0648\u0645 \u0631\u0627 \u062a\u0645\u06cc\u0632 \u06a9\u0646",
    },
  ],
  [
    "The end of the month.",
    "\u0622\u062e\u0631 \u0645\u0627\u0647 \u0627\u062c\u0627\u0631\u0647 \u0631\u0627 \u0628\u062f\u0647",
    {
      kind: "task",
      title: "\u0627\u062c\u0627\u0631\u0647 \u0631\u0627 \u0628\u062f\u0647",
      date: "2027-01-20",
    },
  ],
  [
    "The weekday and the date of one day.",
    "\u0634\u0646\u0628\u0647 \u06f1\u06f0 \u0628\u0647\u0645\u0646 \u062c\u0644\u0633\u0647",
    { kind: "event", title: "\u062c\u0644\u0633\u0647", date: "2027-01-30" },
  ],
  [
    "From 10 to 15 Bahman is not one day.",
    "\u0633\u0641\u0631 \u0627\u0632 \u06f1\u06f0 \u062a\u0627 \u06f1\u06f5 \u0628\u0647\u0645\u0646",
    {
      kind: "task",
      title:
        "\u0633\u0641\u0631 \u0627\u0632 \u06f1\u06f0 \u062a\u0627 \u06f1\u06f5 \u0628\u0647\u0645\u0646",
    },
  ],
  [
    "Yesterday's report, to send tomorrow.",
    "\u06af\u0632\u0627\u0631\u0634 \u062f\u06cc\u0631\u0648\u0632 \u0631\u0627 \u0641\u0631\u062f\u0627 \u0628\u0641\u0631\u0633\u062a",
    {
      kind: "task",
      title:
        "\u06af\u0632\u0627\u0631\u0634 \u062f\u06cc\u0631\u0648\u0632 \u0631\u0627 \u0628\u0641\u0631\u0633\u062a",
      date: "2027-01-02",
    },
  ],
  [
    "Two nights are not a time.",
    "\u0631\u0632\u0631\u0648 \u0647\u062a\u0644 \u06f2 \u0634\u0628",
    {
      kind: "task",
      title: "\u0631\u0632\u0631\u0648 \u0647\u062a\u0644 \u06f2 \u0634\u0628",
    },
  ],
  [
    "Two thousand guests are not money.",
    "\u0645\u0647\u0645\u0627\u0646\u06cc \u062f\u0648 \u0647\u0632\u0627\u0631 \u0646\u0641\u0631",
    {
      kind: "event",
      title:
        "\u0645\u0647\u0645\u0627\u0646\u06cc \u062f\u0648 \u0647\u0632\u0627\u0631 \u0646\u0641\u0631",
    },
  ],
  [
    "A thousand things to do.",
    "\u0647\u0632\u0627\u0631 \u06a9\u0627\u0631 \u062f\u0627\u0631\u0645",
    {
      kind: "task",
      title:
        "\u0647\u0632\u0627\u0631 \u06a9\u0627\u0631 \u062f\u0627\u0631\u0645",
    },
  ],
  [
    "A watch is not a time.",
    "\u0633\u0627\u0639\u062a \u0645\u0686\u06cc \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646 \u062e\u0631\u06cc\u062f\u0645",
    {
      kind: "expense",
      title: "\u0633\u0627\u0639\u062a \u0645\u0686\u06cc",
      amount: { minor: 20_000_000, currency: "IRR" },
    },
  ],
  [
    '"We in" has the letters of "mother".',
    "\u0645\u0627 \u062f\u0631 \u062e\u0627\u0646\u0647 \u0646\u0627\u0646 \u062e\u0631\u06cc\u062f\u06cc\u0645 \u06f2\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title:
        "\u0645\u0627 \u062f\u0631 \u062e\u0627\u0646\u0647 \u0646\u0627\u0646",
      amount: { minor: 200_000, currency: "IRR" },
    },
  ],
  [
    "Arabic yeh and kaf.",
    "\u064a\u0627\u062f\u0645 \u0628\u0627\u0634\u0647 \u0643\u062a\u0627\u0628 \u0628\u062e\u0631\u0645",
    {
      kind: "task",
      title: "\u0643\u062a\u0627\u0628 \u0628\u062e\u0631\u0645",
    },
  ],
  [
    "A note keeps everything.",
    "\u06cc\u0627\u062f\u062f\u0627\u0634\u062a: \u0641\u0631\u062f\u0627 \u062a\u0648\u0644\u062f \u0639\u0644\u06cc \u0627\u0633\u062a",
    {
      kind: "note",
      title:
        "\u0641\u0631\u062f\u0627 \u062a\u0648\u0644\u062f \u0639\u0644\u06cc \u0627\u0633\u062a",
    },
  ],
  [
    "A note without a colon is a word.",
    "\u06cc\u0627\u062f\u062f\u0627\u0634\u062a \u0641\u0631\u062f\u0627 \u0631\u0627 \u0628\u062e\u0648\u0627\u0646",
    {
      kind: "task",
      title:
        "\u06cc\u0627\u062f\u062f\u0627\u0634\u062a \u0631\u0627 \u0628\u062e\u0648\u0627\u0646",
      date: "2027-01-02",
    },
  ],
  [
    "A plural and its category.",
    "\u06a9\u062a\u0627\u0628\u0647\u0627 \u06f2\u06f0\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title: "\u06a9\u062a\u0627\u0628\u0647\u0627",
      amount: { minor: 2_000_000, currency: "IRR" },
      categoryId: "books",
    },
  ],
  [
    "The category of the whole name.",
    "\u0628\u06cc\u0645\u0647 \u0639\u0645\u0631 \u06f3 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title: "\u0628\u06cc\u0645\u0647 \u0639\u0645\u0631",
      amount: { minor: 30_000_000, currency: "IRR" },
      categoryId: "life",
    },
  ],
  [
    "One word that two categories share.",
    "\u0628\u06cc\u0645\u0647 \u06f3 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title: "\u0628\u06cc\u0645\u0647",
      amount: { minor: 30_000_000, currency: "IRR" },
    },
  ],
  [
    "Nothing is left for the title.",
    "\u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title:
        "\u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646",
      amount: { minor: 20_000_000, currency: "IRR" },
    },
  ],
  [
    "Above the limit.",
    "\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "task",
      title:
        "\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9\u06f9 \u062a\u0648\u0645\u0627\u0646",
    },
  ],
  [
    "Signs around it.",
    "\u0641\u0631\u062f\u0627\u060c \u0633\u0627\u0639\u062a \u06f5\u060c \u062c\u0644\u0633\u0647!",
    {
      kind: "event",
      title: "\u062c\u0644\u0633\u0647!",
      date: "2027-01-02",
      time: "17:00",
    },
  ],
  [
    "250 tomans is said for 250 thousand, so the amount is left open.",
    "\u06f2\u06f5\u06f0 \u062a\u0648\u0645\u0646 \u0646\u0627\u0646 \u062e\u0631\u06cc\u062f\u0645",
    {
      kind: "expense",
      title: "\u06f2\u06f5\u06f0 \u062a\u0648\u0645\u0646 \u0646\u0627\u0646",
    },
  ],
  [
    "2 and a half tomans, for 2 and a half million.",
    "\u062e\u0631\u06cc\u062f \u06f2 \u062a\u0648\u0645\u0646 \u0648 \u0646\u06cc\u0645",
    {
      kind: "expense",
      title:
        "\u062e\u0631\u06cc\u062f \u06f2 \u062a\u0648\u0645\u0646 \u0648 \u0646\u06cc\u0645",
    },
  ],
  [
    "2 million and 500 leaves out the thousand.",
    "\u062f\u0648 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u0648 \u067e\u0648\u0646\u0635\u062f \u062a\u0648\u0645\u0646 \u06a9\u0641\u0634",
    {
      kind: "expense",
      title: "\u06a9\u0641\u0634",
      amount: { minor: 25_000_000, currency: "IRR" },
    },
  ],
  [
    "The same without a currency.",
    "\u06cc\u0647 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u0648 \u062f\u0648\u06cc\u0633\u062a \u062f\u0627\u062f\u0645 \u06a9\u0641\u0634",
    {
      kind: "expense",
      title: "\u06a9\u0641\u0634",
      amount: { minor: 12_000_000, currency: "IRR" },
    },
  ],
  [
    "3 thousand and 500.",
    "\u0633\u0647 \u0647\u0632\u0627\u0631 \u0648 \u067e\u0648\u0646\u0635\u062f \u062f\u0627\u062f\u0645 \u0646\u0627\u0646",
    {
      kind: "expense",
      title: "\u0646\u0627\u0646",
      amount: { minor: 35_000, currency: "IRR" },
    },
  ],
  [
    "2 million, and the 20th of Azar.",
    "\u0642\u0633\u0637 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u0648 \u06f2\u06f0 \u0622\u0630\u0631",
    {
      kind: "expense",
      title: "\u0642\u0633\u0637",
      date: "2026-12-11",
      amount: { minor: 20_000_000, currency: "IRR" },
    },
  ],
  [
    "Thousands with dots.",
    "\u06f1.\u06f2\u06f5\u06f0.\u06f0\u06f0\u06f0 \u062a\u0648\u0645\u0627\u0646 \u06a9\u0641\u0634",
    {
      kind: "expense",
      title: "\u06a9\u0641\u0634",
      amount: { minor: 12_500_000, currency: "IRR" },
    },
  ],
  [
    "Thousands with a slash.",
    "\u06f2\u06f5\u06f0/\u06f0\u06f0\u06f0 \u062a\u0648\u0645\u0627\u0646 \u06a9\u0641\u0634",
    {
      kind: "expense",
      title: "\u06a9\u0641\u0634",
      amount: { minor: 2_500_000, currency: "IRR" },
    },
  ],
  [
    "Toman as one letter.",
    "\u06f3\u06f5\u06f0 \u0647\u0632\u0627\u0631 \u062a \u0642\u0647\u0648\u0647",
    {
      kind: "expense",
      title: "\u0642\u0647\u0648\u0647",
      amount: { minor: 3_500_000, currency: "IRR" },
    },
  ],
  [
    "Got bread is spending.",
    "\u06f3\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0646 \u0646\u0627\u0646 \u06af\u0631\u0641\u062a\u0645 \u0627\u0632 \u06a9\u0627\u0631\u062a \u0645\u0644\u062a",
    {
      kind: "expense",
      title: "\u0646\u0627\u0646",
      amount: { minor: 300_000, currency: "IRR" },
      accountId: "melat",
    },
  ],
  [
    "Got money from Ali is not.",
    "\u0627\u0632 \u0639\u0644\u06cc \u06f3 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u06af\u0631\u0641\u062a\u0645",
    {
      kind: "income",
      title: "\u0627\u0632 \u0639\u0644\u06cc",
      amount: { minor: 30_000_000, currency: "IRR" },
    },
  ],
  [
    "Nothing but the amount was got.",
    "\u06f3 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u06af\u0631\u0641\u062a\u0645",
    {
      kind: "income",
      title:
        "\u06f3 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u06af\u0631\u0641\u062a\u0645",
      amount: { minor: 30_000_000, currency: "IRR" },
    },
  ],
  [
    "A birthday present with its price.",
    "\u06a9\u0627\u062f\u0648\u06cc \u062a\u0648\u0644\u062f \u0633\u0627\u0631\u0627 \u06f7\u06f5\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646",
    {
      kind: "expense",
      title:
        "\u06a9\u0627\u062f\u0648\u06cc \u062a\u0648\u0644\u062f \u0633\u0627\u0631\u0627",
      amount: { minor: 7_500_000, currency: "IRR" },
    },
  ],
  [
    "Dinner at 8.",
    "\u0634\u0627\u0645 \u0628\u0627 \u0633\u0627\u0631\u0627 \u0633\u0627\u0639\u062a \u06f8",
    {
      kind: "event",
      title: "\u0634\u0627\u0645 \u0628\u0627 \u0633\u0627\u0631\u0627",
      time: "20:00",
    },
  ],
  [
    "A class from 5 to 7 in the evening starts at 5.",
    "\u0641\u0631\u062f\u0627 \u06a9\u0644\u0627\u0633 \u06f5 \u062a\u0627 \u06f7 \u0639\u0635\u0631",
    {
      kind: "event",
      title: "\u06a9\u0644\u0627\u0633 \u062a\u0627 \u06f7",
      date: "2027-01-02",
      time: "17:00",
    },
  ],
  [
    "From 10 to 1 in the afternoon starts in the morning.",
    "\u0633\u0627\u0639\u062a \u06f1\u06f0 \u062a\u0627 \u06f1 \u0628\u0639\u062f\u0627\u0632\u0638\u0647\u0631 \u06a9\u0644\u0627\u0633",
    {
      kind: "event",
      title:
        "\u062a\u0627 \u06f1 \u0628\u0639\u062f\u0627\u0632\u0638\u0647\u0631 \u06a9\u0644\u0627\u0633",
      time: "10:00",
    },
  ],
  [
    "18 and 30, without the word minutes.",
    "\u0633\u0627\u0639\u062a \u06f1\u06f8 \u0648 \u06f3\u06f0 \u062c\u0644\u0633\u0647",
    { kind: "event", title: "\u062c\u0644\u0633\u0647", time: "18:30" },
  ],
  [
    "Remind me tomorrow at 8 in the morning.",
    "\u06cc\u0627\u062f\u0645 \u0628\u0646\u062f\u0627\u0632 \u0641\u0631\u062f\u0627 \u06f8 \u0635\u0628\u062d \u062f\u0627\u0631\u0648 \u0628\u062e\u0648\u0631\u0645",
    {
      kind: "event",
      title: "\u062f\u0627\u0631\u0648 \u0628\u062e\u0648\u0631\u0645",
      date: "2027-01-02",
      time: "08:00",
    },
  ],
  [
    "10 Bahman of next year.",
    "\u0633\u0627\u0644 \u0628\u0639\u062f \u06f1\u06f0 \u0628\u0647\u0645\u0646 \u067e\u0627\u0633\u067e\u0648\u0631\u062a",
    {
      kind: "task",
      title: "\u067e\u0627\u0633\u067e\u0648\u0631\u062a",
      date: "2028-01-30",
    },
  ],
  [
    "10 Farvardin of last year.",
    "\u0633\u0641\u0631 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u06f1\u06f0 \u0641\u0631\u0648\u0631\u062f\u06cc\u0646 \u067e\u0627\u0631\u0633\u0627\u0644",
    {
      kind: "expense",
      title: "\u0633\u0641\u0631",
      date: "2025-03-30",
      amount: { minor: 20_000_000, currency: "IRR" },
    },
  ],
  [
    "The 20th of next month, not of this one.",
    "\u0628\u06cc\u0633\u062a\u0645 \u0645\u0627\u0647 \u0628\u0639\u062f \u0642\u0633\u0637 \u0631\u0627 \u0628\u062f\u0647",
    {
      kind: "task",
      title: "\u0642\u0633\u0637 \u0631\u0627 \u0628\u062f\u0647",
      date: "2027-02-09",
    },
  ],
  [
    "The end of next month.",
    "\u0622\u062e\u0631 \u0645\u0627\u0647 \u0628\u0639\u062f \u0627\u062c\u0627\u0631\u0647 \u0631\u0627 \u0628\u062f\u0647",
    {
      kind: "task",
      title: "\u0627\u062c\u0627\u0631\u0647 \u0631\u0627 \u0628\u062f\u0647",
      date: "2027-02-19",
    },
  ],
];

describe("parseCapture", () => {
  it.each(sentences)("reads: %s", (_, text, expected) => {
    expect(parseCapture(text, context)).toEqual({ ...nothing, ...expected });
  });

  it("keeps what the chosen kind has no field for", () => {
    // I spent 2 million tomans on clothes yesterday.
    const text =
      "\u062f\u06cc\u0631\u0648\u0632 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646 \u0628\u0631\u0627\u06cc \u0644\u0628\u0627\u0633 \u062e\u0631\u062c \u06a9\u0631\u062f\u0645";
    expect(parseCapture(text, context, "task")).toEqual({
      ...nothing,
      kind: "task",
      title:
        "\u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u062a\u0648\u0645\u0627\u0646 \u0628\u0631\u0627\u06cc \u0644\u0628\u0627\u0633 \u062e\u0631\u062c \u06a9\u0631\u062f\u0645",
      date: "2026-12-31",
    });
    expect(parseCapture(text, context, "note")).toEqual({
      ...nothing,
      kind: "note",
      title: text,
    });
  });

  it("reads a note again when it is chosen as something else", () => {
    // Note: call tomorrow.
    const text =
      "\u06cc\u0627\u062f\u062f\u0627\u0634\u062a: \u0641\u0631\u062f\u0627 \u0632\u0646\u06af \u0628\u0632\u0646";
    expect(parseCapture(text, context, "task")).toMatchObject({
      title: "\u0632\u0646\u06af \u0628\u0632\u0646",
      date: "2027-01-02",
    });
  });

  it("looks for the category of the chosen kind, and leaves archived ones", () => {
    // Salary, 2 million.
    const text =
      "\u062d\u0642\u0648\u0642 \u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646";
    const archived = context.categories.map((item) => ({
      ...item,
      archived: true,
    }));
    expect(parseCapture(text, context, "income").categoryId).toBe("salary");
    expect(parseCapture(text, context, "expense").categoryId).toBeNull();
    expect(
      parseCapture(text, { ...context, categories: archived }).categoryId,
    ).toBeNull();
  });

  it("chooses none of two names that fit equally well, whatever follows", () => {
    const text =
      "\u0646\u0627\u0646 \u0648 \u0634\u0627\u0645 \u0627\u0632 \u0641\u0631\u0648\u0634\u06af\u0627\u0647 \u06f2\u06f0\u06f0 \u0647\u0632\u0627\u0631 \u062a\u0648\u0645\u0627\u0646";
    const categories = [
      category("bread", "\u0646\u0627\u0646"),
      category("dinner", "\u0634\u0627\u0645"),
      category(
        "shop",
        "\u0641\u0631\u0648\u0634\u06af\u0627\u0647 \u0645\u062d\u0644\u0647",
      ),
    ];
    expect(
      parseCapture(text, { ...context, categories }).categoryId,
    ).toBeNull();
  });

  it("knows every weekday and month", () => {
    const { weekdays, months } = messages.calendar;
    weekdays.forEach((name, index) => {
      // Today is Friday, so Saturday is tomorrow and Friday is in a week.
      expect(parseCapture(`${name} x`, context)).toMatchObject({
        date: `2027-01-0${index + 2}`,
        title: "x",
      });
    });
    for (const name of months) {
      expect(parseCapture(`12 ${name} x`, context)).toMatchObject({
        title: "x",
        date: expect.any(String),
      });
    }
  });

  it("understands the examples of the hint", () => {
    const examples =
      messages.capture.hint.match(/(?<=\u00ab)[^\u00bb]+/g) ?? [];
    expect(examples.map((text) => parseCapture(text, context).kind)).toEqual([
      "expense",
      "task",
      "task",
    ]);
  });

  it.each(["", "   ", "\n"])("returns an empty title for %j", (text) => {
    expect(parseCapture(text, context)).toEqual({
      ...nothing,
      kind: "task",
      title: "",
    });
  });

  it.each([
    "%_' OR 1=1 --",
    ".* \\d+ (a+)+$ [x]",
    "1234567",
    "09121234567",
    "1.2.3",
    "0 0/0 0:0 99:99 31/31",
    "$",
    "\u200c\u200c",
    "\u0640",
  ])("leaves %j as it is", (text) => {
    expect(parseCapture(text, context)).toEqual({
      ...nothing,
      kind: "task",
      title: text.trim(),
    });
  });

  it("stays fast and keeps a title for long input", () => {
    const units = [
      "a",
      "9",
      " ",
      "\u060c",
      "\u200c",
      "1,",
      "1/",
      "%",
      "\u0633\u06cc\u0635\u062f",
      "\u0648 \u0646\u06cc\u0645 ",
      "\u06f2 \u0645\u06cc\u0644\u06cc\u0648\u0646 \u0648 ",
      "\u0634\u0646\u0628\u0647 ",
      "\u0633\u0627\u0639\u062a \u06f5 ",
    ];
    const start = performance.now();
    for (const unit of units) {
      const text = `x ${unit.repeat(1000).slice(0, 1000)} x`;
      for (const kind of CAPTURE_KINDS) {
        expect(parseCapture(text, context, kind).title).not.toBe("");
      }
    }
    expect(performance.now() - start).toBeLessThan(5_000);
  });
});
