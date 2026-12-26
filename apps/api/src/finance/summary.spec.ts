import { summarize, type SummaryRow } from './summary.js';

const row = (overrides: Partial<SummaryRow>): SummaryRow => ({
  currency: 'IRR',
  type: 'expense',
  categoryId: null,
  categoryName: null,
  total: '0',
  ...overrides,
});

describe('summarize', () => {
  it('returns nothing without transactions', () => {
    expect(summarize([])).toEqual([]);
  });

  it('adds up income and expense and keeps currencies apart', () => {
    const result = summarize([
      row({ currency: 'USD', total: '250' }),
      row({ type: 'income', total: '1000' }),
      row({ categoryId: 'food', categoryName: 'Food', total: '300' }),
      row({ total: '400' }),
    ]);

    expect(result).toMatchObject([
      { currency: 'IRR', income: 1000, expense: 700, net: 300 },
      { currency: 'USD', income: 0, expense: 250, net: -250 },
    ]);
    expect(result[0].categories.map(({ total }) => total)).toEqual([
      1000, 400, 300,
    ]);
  });

  it('refuses totals that would lose precision', () => {
    expect(() => summarize([row({ total: '9007199254740993' })])).toThrow(
      RangeError,
    );
  });
});
