import { BadRequestException } from '@nestjs/common';
import { resolveToAmount } from './transfer.js';

describe('resolveToAmount', () => {
  it('uses the same amount within one currency', () => {
    expect(resolveToAmount({ amount: 500 }, 'IRR', 'IRR')).toBe(500);
    expect(resolveToAmount({ amount: 500, toAmount: 500 }, 'IRR', 'IRR')).toBe(
      500,
    );
  });

  it('rejects a different amount within one currency', () => {
    expect(() =>
      resolveToAmount({ amount: 500, toAmount: 400 }, 'IRR', 'IRR'),
    ).toThrow(BadRequestException);
  });

  it('uses the given amount between currencies', () => {
    expect(
      resolveToAmount({ amount: 1_000_000, toAmount: 150 }, 'IRR', 'USD'),
    ).toBe(150);
  });

  it('requires the amount between currencies', () => {
    expect(() => resolveToAmount({ amount: 500 }, 'IRR', 'USD')).toThrow(
      BadRequestException,
    );
  });
});
