import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, ne, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { pushSubscriptions, users } from '../db/schema.js';
import { conflictOnReference } from '../shared/database-errors.js';
import { failureReason, withoutValues } from './failure-reason.js';
import {
  PushSender,
  type PushMessage,
  type PushTarget,
} from './push-sender.js';
import type { Subscribe } from './push.schemas.js';

const TEST_TTL = 60;

export interface PushFailure {
  /** HTTP status, or the code of a network error. */
  reason: string;
  isTemporary: boolean;
}

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    private readonly sender: PushSender,
  ) {}

  async subscribe(
    ownerId: string,
    sessionHash: string,
    { endpoint, keys, timeZone }: Subscribe,
  ): Promise<void> {
    const saved = this.db.transaction(async (tx) => {
      // Two tabs may send the same values at once. The lock puts them in order.
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, ownerId))
        .for('update');
      // The browser has signed in again since.
      await tx
        .delete(pushSubscriptions)
        .where(
          and(
            eq(pushSubscriptions.endpoint, endpoint),
            ne(pushSubscriptions.sessionHash, sessionHash),
          ),
        );
      const values = { endpoint, ...keys, timeZone };
      await tx
        .insert(pushSubscriptions)
        .values({ sessionHash, ...values })
        .onConflictDoUpdate({
          target: pushSubscriptions.sessionHash,
          set: {
            ...values,
            // In another time zone the same reminder has another time. Without
            // a new start, one that was sent already could come again.
            createdAt: sql`case when ${pushSubscriptions.timeZone} = excluded.time_zone then ${pushSubscriptions.createdAt} else excluded.created_at end`,
          },
        });
    });
    await withoutValues(
      conflictOnReference(saved, 'The session has just ended'),
    );
  }

  async unsubscribe(sessionHash: string): Promise<void> {
    await this.db
      .delete(pushSubscriptions)
      .where(eq(pushSubscriptions.sessionHash, sessionHash));
  }

  async sendTest(sessionHash: string): Promise<void> {
    const [subscription] = await this.db
      .select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.sessionHash, sessionHash));
    if (!subscription) throw new NotFoundException('No subscription');

    if (await this.send(subscription, { type: 'test' }, TEST_TTL)) {
      throw new BadGatewayException('The push service did not accept it');
    }
  }

  /** Returns why it failed, or nothing. Ends a subscription that is gone. */
  async send(
    subscription: PushTarget & { id: string },
    message: PushMessage,
    ttl: number,
  ): Promise<PushFailure | undefined> {
    const failure = await this.trySend(subscription, message, ttl);
    if (!failure) return undefined;

    this.logger.warn(`A push message was not accepted: ${failure.reason}`);
    if (failure.reason === '404' || failure.reason === '410') {
      const { id, endpoint } = subscription;
      await withoutValues(
        this.db.delete(pushSubscriptions).where(
          and(
            eq(pushSubscriptions.id, id),
            // The browser may have sent a new address in the meantime.
            eq(pushSubscriptions.endpoint, endpoint),
          ),
        ),
      );
    }
    return failure;
  }

  private async trySend(
    target: PushTarget,
    message: PushMessage,
    ttl: number,
  ): Promise<PushFailure | undefined> {
    try {
      const status = await this.sender.send(target, message, ttl);
      if (status >= 200 && status < 300) return undefined;
      return {
        reason: String(status),
        isTemporary: status === 429 || status >= 500,
      };
    } catch (error) {
      return { reason: failureReason(error), isTemporary: true };
    }
  }
}
