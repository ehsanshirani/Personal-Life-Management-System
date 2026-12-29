import { readAmounts } from './amounts.js';

describe('readAmounts', () => {
  it('reads toman as rials, and dollars and euros as cents', () => {
    expect(readAmounts('2,000,000')).toEqual([
      { currency: 'IRR', amount: 20_000_000 },
      { currency: 'USD', amount: 200_000_000 },
      { currency: 'EUR', amount: 200_000_000 },
    ]);
  });

  it.each([
    '\u06f2\u066c\u06f0\u06f0\u06f0',
    '\u0662\u0660\u0660\u0660',
    '2 000',
    '2000.0',
    '2000\u066b0',
  ])('reads %j', (query) => {
    expect(readAmounts(query)[0]).toEqual({ currency: 'IRR', amount: 20_000 });
  });

  it('leaves out a currency with fewer decimal places', () => {
    expect(readAmounts('12.34')).toEqual([
      { currency: 'USD', amount: 1234 },
      { currency: 'EUR', amount: 1234 },
    ]);
    expect(readAmounts('12.345')).toEqual([]);
  });

  it.each(['', 'rent', '2000 rent', '-5', '0', '1.2.3', '9'.repeat(100)])(
    'has no amount for %j',
    (query) => {
      expect(readAmounts(query)).toEqual([]);
    },
  );
});
