import { describe, expect, it } from 'vitest';
import { toTransactionsCsv, type CsvTransaction } from './transactions-csv.js';

const transaction = (change: Partial<CsvTransaction> = {}): CsvTransaction => ({
  occurredOn: '2026-12-29',
  type: 'expense',
  amount: 1_500_000,
  currency: 'IRR',
  account: 'Bank',
  toAccount: null,
  toAmount: null,
  toCurrency: null,
  category: 'Food',
  description: 'Lunch',
  ...change,
});
const HEADER =
  'date,jalali_date,type,amount,currency,account,to_account,to_amount,to_currency,category,description';
/** The only row, without the header and the last line break. */
const rowOf = (change?: Partial<CsvTransaction>) =>
  toTransactionsCsv([transaction(change)]).slice(
    `\ufeff${HEADER}\r\n`.length,
    -'\r\n'.length,
  );

describe('toTransactionsCsv', () => {
  it('starts with a byte order mark and ends each line with CRLF', () => {
    expect(toTransactionsCsv([])).toBe(`\ufeff${HEADER}\r\n`);
    expect(toTransactionsCsv([transaction()])).toBe(
      `\ufeff${HEADER}\r\n2026-12-29,1405-10-08,expense,1500000,IRR,Bank,,,,Food,Lunch\r\n`,
    );
  });

  it('writes both sides of a transfer between two currencies', () => {
    expect(
      rowOf({
        type: 'transfer',
        toAccount: 'Card',
        toAmount: 1_050,
        toCurrency: 'USD',
        category: null,
        description: '',
      }),
    ).toBe('2026-12-29,1405-10-08,transfer,1500000,IRR,Bank,Card,10.50,USD,,');
  });

  it.each([
    [1, 'IRR', '1'],
    [1, 'USD', '0.01'],
    [100, 'EUR', '1.00'],
    [10_000_000_000_000, 'USD', '100000000000.00'],
  ] as const)('writes %i %s as %s', (amount, currency, expected) => {
    expect(rowOf({ amount, currency }).split(',')[3]).toBe(expected);
  });

  it.each([
    ['a,b', '"a,b"'],
    ['say "hi"', '"say ""hi"""'],
    ['two\nlines', '"two\nlines"'],
    ['two\r\nlines', '"two\r\nlines"'],
    ['\u0646\u0627\u0646', '\u0646\u0627\u0646'],
  ])('quotes %j only when needed', (description, expected) => {
    expect(rowOf({ description })).toBe(
      `2026-12-29,1405-10-08,expense,1500000,IRR,Bank,,,,Food,${expected}`,
    );
  });

  it.each(['=1+1', '+1', '-1', '@SUM(A1)', '\t=1'])(
    'makes %j harmless in every text column',
    (text) => {
      const cells = rowOf({
        account: text,
        toAccount: text,
        category: text,
        description: text,
      }).split(',');
      for (const index of [5, 6, 9, 10]) {
        expect(cells[index]).toBe(`'${text}`);
      }
    },
  );

  it('makes a formula harmless inside quotes too', () => {
    expect(rowOf({ description: '\r=HYPERLINK("x","y")' })).toContain(
      `"'\r=HYPERLINK(""x"",""y"")"`,
    );
  });

  it('leaves the Jalali date of a year far away empty', () => {
    expect(rowOf({ occurredOn: '9999-12-31' })).toMatch(/^9999-12-31,,expense/);
  });
});
