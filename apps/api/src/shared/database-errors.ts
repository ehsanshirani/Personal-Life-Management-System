import {
  BadRequestException,
  ConflictException,
  type HttpException,
} from '@nestjs/common';

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';
const CHECK_VIOLATION = '23514';

export function conflictOnDuplicate<T>(query: PromiseLike<T>, message: string) {
  return translate(UNIQUE_VIOLATION, query, new ConflictException(message));
}

export function conflictOnReference<T>(query: PromiseLike<T>, message: string) {
  return translate(
    FOREIGN_KEY_VIOLATION,
    query,
    new ConflictException(message),
  );
}

export function badRequestOnCheck<T>(query: PromiseLike<T>, message: string) {
  return translate(CHECK_VIOLATION, query, new BadRequestException(message));
}

async function translate<T>(
  code: string,
  query: PromiseLike<T>,
  exception: HttpException,
): Promise<T> {
  try {
    return await query;
  } catch (error) {
    throw databaseErrorCode(error) === code ? exception : error;
  }
}

export function databaseErrorCode(error: unknown): unknown {
  const cause = error instanceof Error ? (error.cause ?? error) : error;
  return typeof cause === 'object' && cause !== null && 'code' in cause
    ? cause.code
    : undefined;
}
