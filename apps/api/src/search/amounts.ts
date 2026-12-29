import { currency } from '../db/schema.js';
import { MAX_AMOUNT } from '../finance/finance.schemas.js';
import { toPlainText } from '../shared/text-search.js';

/**
 * Decimal places between the amount that the user reads and the stored one.
 * IRR is stored in rials and shown in tomans (1 toman = 10 rials).
 */
const DECIMALS = { IRR: 1, USD: 2, EUR: 2 };

/** What a query that is an amount means in each currency. Empty for other text. */
export function readAmounts(query: string) {
  const plain = toPlainText(query)
    // Separators of thousands, and marks of the text direction.
    .replace(/[\s,\u066c\u060c\u200e\u200f]/g, '')
    .replace('\u066b', '.');
  const match = /^(\d+)(?:\.(\d+))?$/.exec(plain);
  if (!match) return [];

  const [, whole, fraction = ''] = match;
  return currency.enumValues
    .filter((code) => fraction.length <= DECIMALS[code])
    .map((code) => ({
      currency: code,
      amount: Number(whole + fraction.padEnd(DECIMALS[code], '0')),
    }))
    .filter(({ amount }) => amount > 0 && amount <= MAX_AMOUNT);
}
