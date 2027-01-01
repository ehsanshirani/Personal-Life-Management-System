import type { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateVAPIDKeys } from 'web-push';
import type { Env } from '../config/env.js';
import type { PushKeys } from './push-keys.js';
import { PushSender, vapidSubject } from './push-sender.js';

describe('PushSender', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sends an encrypted message and does not follow redirects', async () => {
    const keys = generateVAPIDKeys();
    const sender = new PushSender(
      { find: () => Promise.resolve(keys) } as PushKeys,
      { get: () => ['https://plms.example'] } as unknown as ConfigService<
        Env,
        true
      >,
    );
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 302 }));
    const target = {
      endpoint: 'https://web.push.apple.com/abc',
      p256dh: generateVAPIDKeys().publicKey,
      auth: 'A'.repeat(22),
    };
    const message = {
      type: 'task',
      id: 'id',
      title: 'Dentist',
      startOn: '2027-01-02',
      startTime: null,
    } as const;
    expect(await sender.send(target, message, 90)).toBe(302);

    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(target.endpoint);
    expect(init).toMatchObject({ method: 'POST', redirect: 'manual' });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    const headers = new Headers(init?.headers);
    expect(headers.get('TTL')).toBe('90');
    expect(headers.get('Urgency')).toBe('high');
    expect(Buffer.from(init?.body as Uint8Array).toString()).not.toContain(
      'Dentist',
    );
    const token = /^vapid t=[^.]+\.([^.]+)\./.exec(
      headers.get('Authorization')!,
    );
    expect(
      JSON.parse(Buffer.from(token![1], 'base64url').toString()),
    ).toMatchObject({
      aud: 'https://web.push.apple.com',
      sub: 'https://plms.example',
    });
  });
});

describe('vapidSubject', () => {
  it.each([
    [['http://localhost:3100'], 'https://example.com'],
    [['https://localhost:3100', 'https://localhost'], 'https://example.com'],
    [['http://localhost:3100', 'https://plms.example'], 'https://plms.example'],
  ])('takes the public address of the app from %j', (origins, subject) => {
    expect(vapidSubject(origins)).toBe(subject);
  });
});
