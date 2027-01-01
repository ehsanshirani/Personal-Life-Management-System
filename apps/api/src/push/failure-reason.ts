import { HttpException } from '@nestjs/common';

/**
 * A short reason that is safe to log. The message of Drizzle holds the values
 * of the query, such as endpoints and keys, so only its cause is used.
 */
export function failureReason(error: unknown): string {
  const cause = error instanceof Error ? (error.cause ?? error) : error;
  if (!(cause instanceof Error)) return 'unknown';
  return 'code' in cause && typeof cause.code === 'string'
    ? cause.code
    : cause.message;
}

/** For queries whose values must not be in the log of a failed request. */
export async function withoutValues<T>(query: PromiseLike<T>): Promise<T> {
  try {
    return await query;
  } catch (error) {
    if (error instanceof HttpException) throw error;
    // The cause is left out on purpose: PostgreSQL can repeat values in it.
    throw new Error(`Push query failed: ${failureReason(error)}`);
  }
}
