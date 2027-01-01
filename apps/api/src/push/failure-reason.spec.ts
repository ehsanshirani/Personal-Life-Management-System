import { ConflictException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { failureReason, withoutValues } from './failure-reason.js';

const PRIVATE = 'https://fcm.googleapis.com/private';
const queryError = new Error(`Failed query, params: ${PRIVATE}`, {
  cause: Object.assign(new Error('duplicate key'), {
    code: '23505',
    detail: `Key (endpoint)=(${PRIVATE})`,
  }),
});

describe('failureReason', () => {
  it('prefers the code, and never uses the message of the query', () => {
    expect(failureReason(queryError)).toBe('23505');
    const timeout = new DOMException('timed out', 'TimeoutError');
    expect(failureReason(timeout)).toBe('timed out');
    expect(failureReason('text')).toBe('unknown');
  });
});

describe('withoutValues', () => {
  it('hides the values of a failed query', async () => {
    const error: unknown = await withoutValues(
      Promise.reject(queryError),
    ).catch((caught: unknown) => caught);
    expect(error).toEqual(new Error('Push query failed: 23505'));
    expect((error as Error).cause).toBeUndefined();
  });

  it('keeps an answer for the client', async () => {
    const conflict = new ConflictException('ended');
    await expect(withoutValues(Promise.reject(conflict))).rejects.toBe(
      conflict,
    );
  });
});
