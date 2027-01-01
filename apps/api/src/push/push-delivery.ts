import { Injectable, Logger } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  eq,
  getTableColumns,
  gt,
  isNotNull,
  lt,
  lte,
  sql,
} from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { pushDeliveries, pushSubscriptions, sessions } from '../db/schema.js';
import { RemindersService } from '../reminders/reminders.service.js';
import { failureReason } from './failure-reason.js';
import { PushService } from './push.service.js';

const MINUTE = 60_000;
/** Older reminders are not sent: the server may have been down for long. */
const MAX_AGE = 24 * 60 * MINUTE;
/** The pauses after each failed attempt but the last one. */
const PAUSES = [1, 5, 15, 60].map((minutes) => minutes * MINUTE);
const MAX_ATTEMPTS = PAUSES.length + 1;

type Subscription = typeof pushSubscriptions.$inferSelect & { ownerId: string };
type Reminder = Awaited<ReturnType<RemindersService['findAll']>>['due'][number];

/** Sends the reminders that are due to all browsers that asked for them. */
@Injectable()
export class PushDelivery {
  private readonly logger = new Logger(PushDelivery.name);

  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    private readonly reminders: RemindersService,
    private readonly push: PushService,
  ) {}

  async run(now: Date): Promise<void> {
    // With some reserve, in case the clock is set back.
    const forgotten = new Date(now.getTime() - 2 * MAX_AGE);
    await this.db
      .delete(pushDeliveries)
      .where(lt(pushDeliveries.remindAt, forgotten));

    // Expired sessions stay in the table until the next sign-in.
    const subscriptions = await this.db
      .select({
        ...getTableColumns(pushSubscriptions),
        ownerId: sessions.userId,
      })
      .from(pushSubscriptions)
      .innerJoin(
        sessions,
        eq(sessions.tokenHash, pushSubscriptions.sessionHash),
      )
      .where(gt(sessions.expiresAt, now));
    await this.forEach(subscriptions, (subscription) =>
      this.deliverTo(subscription, now),
    );
  }

  private async deliverTo(
    subscription: Subscription,
    now: Date,
  ): Promise<void> {
    const { ownerId, timeZone, createdAt } = subscription;
    const { due } = await this.reminders.findAll(ownerId, { timeZone }, now);
    const earliest = Math.max(now.getTime() - MAX_AGE, createdAt.getTime());
    await this.forEach(
      due.filter(({ remindAt }) => Date.parse(remindAt) > earliest),
      (reminder) => this.deliver(subscription, reminder, now),
    );
  }

  private async deliver(
    subscription: Subscription,
    { id, remindAt, source, startOn, startTime }: Reminder,
    now: Date,
  ): Promise<void> {
    const key = {
      subscriptionId: subscription.id,
      reminderId: id,
      remindAt: new Date(remindAt),
    };
    const attempt = await this.claim(key, now);
    if (!attempt) return;

    const end = key.remindAt.getTime() + MAX_AGE;
    const failure = await this.push.send(
      subscription,
      { type: source.type, id, title: source.title, startOn, startTime },
      Math.ceil((end - now.getTime()) / 1000),
    );
    const pause = failure?.isTemporary ? PAUSES[attempt - 1] : undefined;
    await this.db
      .update(pushDeliveries)
      .set(
        failure
          ? {
              lastError: failure.reason,
              nextAttemptAt: new Date(
                pause === undefined ? end : now.getTime() + pause,
              ),
            }
          : { deliveredAt: new Date() },
      )
      .where(
        and(
          eq(pushDeliveries.subscriptionId, key.subscriptionId),
          eq(pushDeliveries.reminderId, key.reminderId),
          eq(pushDeliveries.remindAt, key.remindAt),
        ),
      );
  }

  /**
   * Returns the number of the attempt, or nothing when it is not our turn.
   * Only a stored failure allows another attempt. When the server stops
   * between sending and storing, the reminder is rather lost than sent twice.
   */
  private async claim(
    key: { subscriptionId: string; reminderId: string; remindAt: Date },
    now: Date,
  ): Promise<number | undefined> {
    const [claimed] = await this.db
      .insert(pushDeliveries)
      .values({ ...key, attempts: 1, nextAttemptAt: now })
      .onConflictDoUpdate({
        target: [
          pushDeliveries.subscriptionId,
          pushDeliveries.reminderId,
          pushDeliveries.remindAt,
        ],
        set: {
          attempts: sql`${pushDeliveries.attempts} + 1`,
          lastError: null,
        },
        setWhere: and(
          isNotNull(pushDeliveries.lastError),
          lte(pushDeliveries.nextAttemptAt, now),
          lt(pushDeliveries.attempts, MAX_ATTEMPTS),
        ),
      })
      .returning({ attempt: pushDeliveries.attempts });
    return claimed?.attempt;
  }

  /** All at once, so that a slow or failing one does not hold up the others. */
  private async forEach<T>(
    items: T[],
    work: (item: T) => Promise<void>,
  ): Promise<void> {
    await Promise.all(
      items.map(async (item) => {
        try {
          await work(item);
        } catch (error) {
          this.logger.error(`Delivery failed: ${failureReason(error)}`);
        }
      }),
    );
  }
}
