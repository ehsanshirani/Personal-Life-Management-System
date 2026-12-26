import { describe, expect, it } from "vitest";
import { toLatinDigits, toPersianDigits } from "@/shared/digits";
import { formatAmount, parseAmount, toAmountInput } from "./money";

describe("formatAmount", () => {
  it.each([
    [20_000_000, "IRR", "2\u066c000\u066c000"],
    [5, "IRR", "0\u066b5"],
    [0, "IRR", "0"],
    [-12_340, "IRR", "\u22121\u066c234"],
    [1_050, "USD", "10\u066b50"],
    [7, "EUR", "0\u066b07"],
  ] as const)("formats %i %s", (amount, currency, expected) => {
    expect(formatAmount(amount, currency)).toBe(toPersianDigits(expected));
  });
});

describe("parseAmount", () => {
  it.each([
    ["2000000", "IRR", 20_000_000],
    ["2,000,000", "IRR", 20_000_000],
    [toPersianDigits("2\u066c000\u066c000"), "IRR", 20_000_000],
    ["\u0661\u0662", "IRR", 120],
    ["0.5", "IRR", 5],
    ["10.5", "USD", 1_050],
    ["-3", "USD", -300],
    ["-0", "USD", 0],
  ] as const)("reads %s %s", (text, currency, expected) => {
    expect(parseAmount(text, currency)).toBe(expected);
  });

  it.each([
    ["", "IRR"],
    ["abc", "IRR"],
    ["1.25", "IRR"],
    ["1.005", "USD"],
    ["1e5", "USD"],
    ["1.2.3", "USD"],
    ["9999999999999999", "IRR"],
  ] as const)("rejects %j %s", (text, currency) => {
    expect(parseAmount(text, currency)).toBeNull();
  });

  it("reads back what the input and the display show", () => {
    for (const amount of [0, 5, 10, 1_234_567, -98_765]) {
      for (const currency of ["IRR", "USD"] as const) {
        expect(parseAmount(toAmountInput(amount, currency), currency)).toBe(
          amount,
        );
        expect(parseAmount(formatAmount(amount, currency), currency)).toBe(
          amount,
        );
      }
    }
  });
});

it("converts digits both ways", () => {
  expect(toLatinDigits(toPersianDigits("0123456789"))).toBe("0123456789");
});
