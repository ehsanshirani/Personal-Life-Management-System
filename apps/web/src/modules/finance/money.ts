import { toLatinDigits, toPersianDigits } from "@/shared/digits";
import type { Currency } from "./types";

/**
 * Decimal places between the displayed unit and the stored one.
 * IRR is stored in rials and shown in tomans (1 toman = 10 rials).
 */
const DECIMALS: Record<Currency, number> = { IRR: 1, USD: 2, EUR: 2 };

const GROUP_SEPARATOR = "\u066c";
const DECIMAL_SEPARATOR = "\u066b";
const MINUS = "\u2212";

/** The same limit as the API. */
const MAX_AMOUNT = 10_000_000_000_000;

function split(amount: number, currency: Currency) {
  const decimals = DECIMALS[currency];
  const digits = String(Math.abs(amount)).padStart(decimals + 1, "0");
  return {
    sign: amount < 0,
    whole: digits.slice(0, -decimals),
    fraction: digits.slice(-decimals),
  };
}

export function formatAmount(amount: number, currency: Currency): string {
  const { sign, whole, fraction } = split(amount, currency);
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, GROUP_SEPARATOR);
  const hasFraction = Number(fraction) !== 0;
  return toPersianDigits(
    `${sign ? MINUS : ""}${grouped}${hasFraction ? DECIMAL_SEPARATOR + fraction : ""}`,
  );
}

/** Plain text for an input, which parseAmount reads back to the same amount. */
export function toAmountInput(amount: number, currency: Currency): string {
  const { sign, whole, fraction } = split(amount, currency);
  const hasFraction = Number(fraction) !== 0;
  return `${sign ? "-" : ""}${whole}${hasFraction ? `.${fraction}` : ""}`;
}

/** Reads an amount without floating point. Returns null when the text is not valid. */
export function parseAmount(text: string, currency: Currency): number | null {
  const normalized = toLatinDigits(text)
    .replace(/[\s,\u066c\u060c\u200e\u200f]/g, "")
    .replace(/\u066b/g, ".")
    .replace(/\u2212/g, "-");
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(normalized);
  if (!match) return null;

  const [, sign, whole, fraction = ""] = match;
  const decimals = DECIMALS[currency];
  if (fraction.length > decimals) return null;

  const amount = Number(whole + fraction.padEnd(decimals, "0"));
  if (amount > MAX_AMOUNT) return null;
  return sign && amount !== 0 ? -amount : amount;
}
