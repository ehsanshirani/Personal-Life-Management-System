import { createHash, randomBytes } from 'node:crypto';
import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, lte, ne } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { sessions, users } from '../db/schema.js';
import type { ChangePassword, SignIn } from './auth.schemas.js';
import { LoginLimiter } from './login-limiter.js';
import { hashPassword, verifyPassword } from './password.js';

const SESSION_LENGTH = 30 * 24 * 60 * 60_000;
const WRONG_CREDENTIALS = 'Wrong email or password';
const WRONG_PASSWORD = 'Wrong current password';

export interface Session {
  token: string;
  expiresAt: Date;
}

@Injectable()
export class AuthService {
  /** Checked for an unknown email, so that both failures take equally long. */
  private readonly noPassword = hashPassword(randomBytes(32).toString('hex'));

  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    private readonly limiter: LoginLimiter,
  ) {}

  async signIn({ email, password }: SignIn, address: string): Promise<Session> {
    this.limiter.start(address);
    const [user] = await this.db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email));
    const hash = user?.passwordHash ?? (await this.noPassword);
    const isCorrect = await verifyPassword(password, hash);
    if (!user || !isCorrect) {
      throw new UnauthorizedException(WRONG_CREDENTIALS);
    }
    const session = await this.db.transaction(async (tx) => {
      // The lock makes a password change wait, or this sign-in wait for the
      // change. Otherwise the change would miss the new session.
      const [current] = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, user.id), eq(users.passwordHash, hash)))
        .for('share');
      if (!current) throw new UnauthorizedException(WRONG_CREDENTIALS);
      return this.createSession(user.id, tx);
    });
    this.limiter.succeed(address);
    return session;
  }

  async createSession(
    userId: string,
    db: Pick<NodePgDatabase, 'delete' | 'insert'> = this.db,
  ): Promise<Session> {
    await db.delete(sessions).where(lte(sessions.expiresAt, new Date()));
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_LENGTH);
    await db
      .insert(sessions)
      .values({ tokenHash: hashToken(token), userId, expiresAt });
    return { token, expiresAt };
  }

  async findSession(token: string) {
    const [session] = await this.db
      .select({ userId: sessions.userId, tokenHash: sessions.tokenHash })
      .from(sessions)
      .where(
        and(
          eq(sessions.tokenHash, hashToken(token)),
          gt(sessions.expiresAt, new Date()),
        ),
      );
    return session as typeof session | undefined;
  }

  /**
   * Keeps the session that asks and ends all others. A wrong password is not
   * answered with 401, because that tells clients that the session has ended.
   */
  async changePassword(
    userId: string,
    token: string,
    { currentPassword, newPassword }: ChangePassword,
    address: string,
  ): Promise<void> {
    this.limiter.start(address);
    const [user] = await this.db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, userId));
    const currentHash = user?.passwordHash ?? (await this.noPassword);
    if (!(await verifyPassword(currentPassword, currentHash))) {
      throw new ForbiddenException(WRONG_PASSWORD);
    }
    this.limiter.succeed(address);

    const passwordHash = await hashPassword(newPassword);
    await this.db.transaction(async (tx) => {
      const { rowCount } = await tx
        .update(users)
        .set({ passwordHash })
        .where(and(eq(users.id, userId), eq(users.passwordHash, currentHash)));
      // Another device was faster, so the given password is an old one now.
      if (rowCount === 0) throw new ForbiddenException(WRONG_PASSWORD);
      await tx
        .delete(sessions)
        .where(
          and(
            eq(sessions.userId, userId),
            ne(sessions.tokenHash, hashToken(token)),
          ),
        );
    });
  }

  async signOut(token: string): Promise<void> {
    await this.db
      .delete(sessions)
      .where(eq(sessions.tokenHash, hashToken(token)));
  }
}

/** A fast hash is enough here: the token is random, unlike a password. */
const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('base64url');
