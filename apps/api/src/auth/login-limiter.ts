import { isIPv6 } from 'node:net';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const MAX_ATTEMPTS = 10;
const WINDOW = 15 * 60_000;

/**
 * Counts attempts for each address, so that a stranger who keeps guessing
 * does not stop the owner from signing in.
 */
@Injectable()
export class LoginLimiter {
  private readonly attempts = new Map<string, number[]>();

  /** Counts before the password is checked, so parallel guesses count too. */
  start(address: string, now = Date.now()): void {
    this.forgetOld(now);
    const key = toKey(address);
    const attempts = this.attempts.get(key) ?? [];
    if (attempts.length >= MAX_ATTEMPTS) {
      throw new HttpException(
        'Too many attempts',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    this.attempts.set(key, [...attempts, now]);
  }

  succeed(address: string): void {
    this.attempts.delete(toKey(address));
  }

  private forgetOld(now: number): void {
    for (const [key, times] of this.attempts) {
      const recent = times.filter((time) => time > now - WINDOW);
      if (recent.length > 0) this.attempts.set(key, recent);
      else this.attempts.delete(key);
    }
  }
}

/**
 * One IPv6 customer gets a whole /64 network and can change address freely
 * inside it, so that network counts as one address.
 */
function toKey(address: string): string {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return mapped[1];
  const [ip] = address.split('%');
  if (!isIPv6(ip)) return address;

  const [head, tail] = ip.toLowerCase().split('::');
  const groups = head ? head.split(':') : [];
  if (tail !== undefined) {
    const after = tail ? tail.split(':').length : 0;
    while (groups.length + after < 8) groups.push('0');
  }
  return groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(':');
}
