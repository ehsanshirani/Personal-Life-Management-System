/** Converts an SQL sum, which arrives as a string, without silently losing precision. */
export function toSafeAmount(value: string | number | null): number {
  const amount = Number(value ?? 0);
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError('Amount is outside the safe integer range');
  }
  return amount;
}
