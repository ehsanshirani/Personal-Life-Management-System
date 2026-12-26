import { BadRequestException } from '@nestjs/common';

interface Transfer {
  amount: number;
  toAmount?: number;
}

/** Returns the amount that arrives in the destination account. */
export function resolveToAmount(
  transfer: Transfer,
  fromCurrency: string,
  toCurrency: string,
): number {
  if (fromCurrency === toCurrency) {
    if (
      transfer.toAmount !== undefined &&
      transfer.toAmount !== transfer.amount
    ) {
      throw new BadRequestException(
        'toAmount must equal amount when both accounts use the same currency',
      );
    }
    return transfer.amount;
  }
  if (transfer.toAmount === undefined) {
    throw new BadRequestException(
      'toAmount is required when the accounts use different currencies',
    );
  }
  return transfer.toAmount;
}
