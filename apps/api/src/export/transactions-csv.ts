import { toJalaali } from 'jalaali-js';
import type { IsoDate } from '../calendar/dates.js';
import { calendarDate } from '../calendar/recurrence.schema.js';
import type { currency, transactionType } from '../db/schema.js';

type Currency = (typeof currency.enumValues)[number];

export interface CsvTransaction {
  occurredOn: IsoDate;
  type: (typeof transactionType.enumValues)[number];
  amount: number;
  currency: Currency;
  account: string;
  toAccount: string | null;
  toAmount: number | null;
  toCurrency: Currency | null;
  category: string | null;
  description: string;
}

const HEADER = [
  'date',
  'jalali_date',
  'type',
  'amount',
  'currency',
  'account',
  'to_account',
  'to_amount',
  'to_currency',
  'category',
  'description',
];

/** Without it, Excel does not read the file as UTF-8. */
const BYTE_ORDER_MARK = '\ufeff';

export function toTransactionsCsv(transactions: CsvTransaction[]): string {
  const rows = transactions.map((row) => [
    row.occurredOn,
    toJalaliDate(row.occurredOn),
    row.type,
    toAmount(row.amount, row.currency),
    row.currency,
    toText(row.account),
    toText(row.toAccount),
    toAmount(row.toAmount, row.toCurrency),
    row.toCurrency ?? '',
    toText(row.category),
    toText(row.description),
  ]);
  const lines = [HEADER, ...rows].map(
    (cells) => `${cells.map(quote).join(',')}\r\n`,
  );
  return BYTE_ORDER_MARK + lines.join('');
}

/** RFC 4180. */
const quote = (cell: string) =>
  /[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;

/** A spreadsheet would run a text that starts like a formula. */
const toText = (text: string | null) =>
  text && /^[=+\-@\t\r]/.test(text) ? `'${text}` : (text ?? '');

/** Rials as they are stored, and cents as dollars or euros. */
function toAmount(amount: number | null, currency: Currency | null): string {
  if (amount === null) return '';
  if (currency === 'IRR') return String(amount);
  const digits = String(amount).padStart(3, '0');
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

/** Empty for a date that cannot be converted, so that the export never fails. */
function toJalaliDate(date: IsoDate): string {
  if (!calendarDate.safeParse(date).success) return '';
  const [year, month, day] = date.split('-').map(Number);
  const { jy, jm, jd } = toJalaali(year, month, day);
  return [jy, jm, jd].map((part) => String(part).padStart(2, '0')).join('-');
}
