import { describe, expect, it } from 'vitest';
import { LoginLimiter } from './login-limiter.js';

const MINUTE = 60_000;

describe('LoginLimiter', () => {
  it('stops after ten attempts and opens again after 15 minutes', () => {
    const limiter = new LoginLimiter();
    for (let attempt = 0; attempt < 10; attempt++) limiter.start(1000);
    expect(() => limiter.start(1000 + 14 * MINUTE)).toThrow();
    expect(() => limiter.start(1000 + 15 * MINUTE)).not.toThrow();
  });

  it('starts over after a successful sign-in', () => {
    const limiter = new LoginLimiter();
    for (let attempt = 0; attempt < 10; attempt++) limiter.start(1000);
    limiter.succeed();
    expect(() => limiter.start(1000)).not.toThrow();
  });
});
