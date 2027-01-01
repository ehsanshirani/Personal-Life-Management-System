import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateRequestDetails } from 'web-push';
import type { Env } from '../config/env.js';
import type { pushSubscriptions } from '../db/schema.js';
import { PushKeys } from './push-keys.js';

const TIMEOUT = 15_000;

/** The service worker of the web app adds the texts around it. */
export type PushMessage =
  | { type: 'test' }
  | {
      type: 'event' | 'task' | 'planned';
      /** Of the reminder. */
      id: string;
      title: string;
      startOn: string;
      startTime: string | null;
    };

export type PushTarget = Pick<
  typeof pushSubscriptions.$inferSelect,
  'endpoint' | 'p256dh' | 'auth'
>;

@Injectable()
export class PushSender {
  private readonly subject: string;

  constructor(
    private readonly keys: PushKeys,
    config: ConfigService<Env, true>,
  ) {
    this.subject = vapidSubject(config.get('CORS_ORIGINS', { infer: true }));
  }

  /**
   * Returns the HTTP status of the push service, and fails when there is no
   * answer. After `ttl` seconds, the service forgets a message that it could
   * not hand over.
   */
  async send(
    { endpoint, p256dh, auth }: PushTarget,
    message: PushMessage,
    ttl: number,
  ): Promise<number> {
    const { method, headers, body } = generateRequestDetails(
      { endpoint, keys: { p256dh, auth } },
      JSON.stringify(message),
      {
        vapidDetails: { subject: this.subject, ...(await this.keys.find()) },
        TTL: ttl,
        urgency: 'high',
      },
    );
    // Not sent by web-push itself, because its timeout starts again with
    // every byte, so a slow server could hold the request forever.
    const response = await fetch(endpoint, {
      method,
      headers: headers as Record<string, string>,
      body: new Uint8Array(body!),
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT),
    });
    await response.body?.cancel();
    return response.status;
  }
}

/**
 * Tells push services who sends, as a URL or an email address. This is the
 * address of the app, and not the email of the user. Apple refuses localhost,
 * so development uses a name that is reserved for examples.
 */
export function vapidSubject(origins: string[]): string {
  const isPublic = (origin: string) =>
    /^https:\/\/(?!localhost(:|$))/.test(origin);
  return origins.find(isPublic) ?? 'https://example.com';
}
