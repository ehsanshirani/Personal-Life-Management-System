import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const MAX_ATTEMPTS = 10;
const WINDOW = 15 * 60_000;

/**
 * Counts attempts for the whole API: it has one user, and requests from the
 * web app all come from the address of the web server.
 */
@Injectable()
export class LoginLimiter {
  private attempts: number[] = [];

  /** Counts before the password is checked, so parallel guesses count too. */
  start(now = Date.now()): void {
    this.attempts = this.attempts.filter((time) => time > now - WINDOW);
    if (this.attempts.length >= MAX_ATTEMPTS) {
      throw new HttpException(
        'Too many attempts',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    this.attempts.push(now);
  }

  succeed(): void {
    this.attempts = [];
  }
}
