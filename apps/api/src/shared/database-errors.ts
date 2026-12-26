import { ConflictException } from '@nestjs/common';

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

function databaseErrorCode(error: unknown): unknown {
  const cause = error instanceof Error ? (error.cause ?? error) : error;
  return typeof cause === 'object' && cause !== null && 'code' in cause
    ? cause.code
    : undefined;
}

export async function conflictOnDuplicate<T>(
  query: PromiseLike<T>,
  message: string,
): Promise<T> {
  return conflictOn(UNIQUE_VIOLATION, query, message);
}

export async function conflictOnReference<T>(
  query: PromiseLike<T>,
  message: string,
): Promise<T> {
  return conflictOn(FOREIGN_KEY_VIOLATION, query, message);
}

async function conflictOn<T>(
  code: string,
  query: PromiseLike<T>,
  message: string,
): Promise<T> {
  try {
    return await query;
  } catch (error) {
    if (databaseErrorCode(error) === code) {
      throw new ConflictException(message);
    }
    throw error;
  }
}
