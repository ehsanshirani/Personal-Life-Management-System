import { describe, expect, it } from 'vitest';
import { LoginLimiter } from './login-limiter.js';

const MINUTE = 60_000;
const ADDRESS = '203.0.113.7';

function useAll(limiter: LoginLimiter, address = ADDRESS) {
  for (let attempt = 0; attempt < 10; attempt++) limiter.start(address, 1000);
}

describe('LoginLimiter', () => {
  it('stops after ten attempts and opens again after 15 minutes', () => {
    const limiter = new LoginLimiter();
    useAll(limiter);
    expect(() => limiter.start(ADDRESS, 1000 + 14 * MINUTE)).toThrow();
    expect(() => limiter.start(ADDRESS, 1000 + 15 * MINUTE)).not.toThrow();
  });

  it('starts over after a successful sign-in from the same address', () => {
    const limiter = new LoginLimiter();
    useAll(limiter);
    limiter.succeed('203.0.113.8');
    expect(() => limiter.start(ADDRESS, 1000)).toThrow();
    limiter.succeed(ADDRESS);
    expect(() => limiter.start(ADDRESS, 1000)).not.toThrow();
  });

  it('does not stop another address', () => {
    const limiter = new LoginLimiter();
    useAll(limiter);
    expect(() => limiter.start('203.0.113.8', 1000)).not.toThrow();
  });

  it.each([
    ['203.0.113.7', '::ffff:203.0.113.7'],
    ['2001:db8:1:2::1', '2001:db8:1:2:ffff:ffff:ffff:ffff'],
    ['2001:db8::1', '2001:0DB8:0:0:5::9'],
    ['::1', '0:0:0:0:0:0:0:1'],
  ])('counts %s and %s as one', (first, second) => {
    const limiter = new LoginLimiter();
    useAll(limiter, first);
    expect(() => limiter.start(second, 1000)).toThrow();
  });

  it.each([
    ['2001:db8:1:2::1', '2001:db8:1:3::1'],
    ['2001:db8::1', '2001:db8:0:1::1'],
  ])('counts %s and %s apart', (first, second) => {
    const limiter = new LoginLimiter();
    useAll(limiter, first);
    expect(() => limiter.start(second, 1000)).not.toThrow();
  });
});
