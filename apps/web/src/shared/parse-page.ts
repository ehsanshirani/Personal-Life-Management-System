/** Reads a page number from a URL. Anything that is not valid means page 1. */
export function parsePage(value: string | undefined): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 && page < 100_000 ? page : 1;
}
