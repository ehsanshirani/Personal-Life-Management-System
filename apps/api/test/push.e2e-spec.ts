import { randomBytes, randomUUID } from 'node:crypto';
import { ConflictException, INestApplication, Logger } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { generateVAPIDKeys } from 'web-push';
import { AuthService } from '../src/auth/auth.service.js';
import {
  events,
  pushDeliveries,
  pushKeys,
  pushSubscriptions,
  sessions,
  tasks,
  users,
} from '../src/db/schema.js';
import { PushDelivery } from '../src/push/push-delivery.js';
import { PushService } from '../src/push/push.service.js';
import {
  PushSender,
  type PushMessage,
  type PushTarget,
} from '../src/push/push-sender.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const day = (offset: number) =>
  new Date(Date.now() + offset * 24 * HOUR).toISOString().slice(0, 10);

/** Always in the future, so always after the subscriptions of these tests. */
const DUE_ON = day(1);
const DUE_AT = Date.parse(`${DUE_ON}T00:00:00Z`);
const after = (milliseconds: number) => new Date(DUE_AT + milliseconds);

const newSubscription = (change: object = {}) => ({
  endpoint: `https://fcm.googleapis.com/fcm/send/${randomBytes(8).toString('hex')}`,
  keys: {
    p256dh: generateVAPIDKeys().publicKey,
    auth: randomBytes(16).toString('base64url'),
  },
  timeZone: 'UTC',
  ...change,
});

describe('Push (e2e)', () => {
  const db = drizzle(testDatabaseUrl);
  /** Other spec files run at the same time and use the local owner. */
  const userId = randomUUID();
  const send =
    vi.fn<
      (target: PushTarget, message: PushMessage, ttl: number) => Promise<number>
    >();
  let app: INestApplication<App>;
  let agent: Agent;
  let delivery: PushDelivery;

  const signIn = async () => {
    const { token } = await app.get(AuthService).createSession(userId);
    return request
      .agent(app.getHttpServer())
      .set('Authorization', `Bearer ${token}`);
  };
  const subscribe = async (by = agent, change: object = {}) => {
    const body = newSubscription(change);
    await by.put('/push/subscription').send(body).expect(204);
    return body;
  };
  const createTask = async (body: object = {}) => {
    const response = await agent
      .post('/tasks')
      .send({ title: 'Task', dueOn: DUE_ON, reminders: [0], ...body })
      .expect(201);
    return (response.body as { id: string }).id;
  };
  const stored = () => db.select().from(pushSubscriptions);

  beforeAll(async () => {
    await db.insert(users).values({ id: userId });
    ({ app } = await createTestApp(userId));
    vi.spyOn(app.get(PushSender), 'send').mockImplementation(send);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    delivery = app.get(PushDelivery);
  });

  beforeEach(async () => {
    await db.delete(sessions).where(eq(sessions.userId, userId));
    await db.delete(tasks).where(eq(tasks.ownerId, userId));
    await db.delete(events).where(eq(events.ownerId, userId));
    send.mockReset().mockResolvedValue(201);
    agent = await signIn();
  });

  afterAll(async () => {
    await app.close();
    await db.$client.end();
  });

  it('creates one key pair, also for requests at the same time', async () => {
    await db.delete(pushKeys);
    const answers = await Promise.all(
      Array.from({ length: 5 }, () => agent.get('/push/key').expect(200)),
    );
    const [first, ...others] = answers.map(({ body }) => body as object);
    expect(first).toEqual({
      publicKey: expect.stringMatching(/^[\w-]{87}$/) as string,
    });
    for (const other of others) expect(other).toEqual(first);
  });

  it('needs a session', async () => {
    const stranger = request(app.getHttpServer());
    await stranger.get('/push/key').expect(401);
    await stranger
      .put('/push/subscription')
      .send(newSubscription())
      .expect(401);
    await stranger.delete('/push/subscription').expect(401);
    await stranger.post('/push/test').expect(401);
  });

  it('refuses an address that is not a push service', async () => {
    const body = newSubscription({ endpoint: 'https://127.0.0.1/a' });
    await agent.put('/push/subscription').send(body).expect(400);
    expect(await stored()).toEqual([]);
  });

  describe('a subscription', () => {
    it('does not change when the same values come again', async () => {
      const body = await subscribe();
      const before = await stored();
      expect(before).toMatchObject([
        { endpoint: body.endpoint, ...body.keys, timeZone: 'UTC' },
      ]);
      await Promise.all([
        agent.put('/push/subscription').send(body).expect(204),
        agent.put('/push/subscription').send(body).expect(204),
      ]);
      expect(await stored()).toEqual(before);
    });

    it('is saved once when two tabs send it first', async () => {
      const body = newSubscription();
      await Promise.all(
        Array.from({ length: 5 }, () =>
          agent.put('/push/subscription').send(body).expect(204),
        ),
      );
      expect(await stored()).toHaveLength(1);
    });

    it('takes a new address, and starts anew only in another zone', async () => {
      await subscribe();
      const [first] = await stored();
      const { endpoint } = await subscribe();
      const [second] = await stored();
      expect(second).toMatchObject({
        id: first.id,
        endpoint,
        createdAt: first.createdAt,
      });
      await subscribe(agent, { timeZone: 'Asia/Tehran' });
      const [third] = await stored();
      expect(third.createdAt.getTime()).toBeGreaterThan(
        first.createdAt.getTime(),
      );
    });

    it('moves to the newer session of the same browser', async () => {
      const { endpoint } = await subscribe();
      const newer = await signIn();
      await subscribe(newer, { endpoint });
      expect(await stored()).toHaveLength(1);
      await agent.post('/push/test').expect(404);
      await newer.post('/push/test').expect(204);
    });

    it('can be removed twice, and only by its own session', async () => {
      await subscribe();
      const other = await signIn();
      await other.delete('/push/subscription').expect(204);
      expect(await stored()).toHaveLength(1);
      await agent.delete('/push/subscription').expect(204);
      await agent.delete('/push/subscription').expect(204);
      expect(await stored()).toEqual([]);
    });

    it('ends when the user signs out', async () => {
      await subscribe();
      await agent.post('/auth/logout').expect(204);
      expect(await stored()).toEqual([]);
    });

    it('is refused when the session ended during the request', async () => {
      const { endpoint, keys, timeZone } = newSubscription();
      await expect(
        app
          .get(PushService)
          .subscribe(userId, 'ended', { endpoint, keys, timeZone }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('the test message', () => {
    it('goes to the browser that asks for it', async () => {
      await agent.post('/push/test').expect(404);
      const { endpoint, keys } = await subscribe();
      await subscribe(await signIn());
      await agent.post('/push/test').expect(204);
      expect(send).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ endpoint, ...keys }),
        { type: 'test' },
        60,
      );
    });

    it('reports a failure, and ends a subscription that is gone', async () => {
      await subscribe();
      send.mockRejectedValueOnce(new Error('offline'));
      await agent.post('/push/test').expect(502);
      send.mockResolvedValueOnce(403);
      await agent.post('/push/test').expect(502);
      send.mockResolvedValueOnce(410);
      await agent.post('/push/test').expect(502);
      await agent.post('/push/test').expect(404);
    });
  });

  describe('the delivery', () => {
    const titles = () =>
      send.mock.calls.map(([, message]) =>
        'title' in message ? message.title : message.type,
      );

    it('sends each reminder once to every browser when it is due', async () => {
      await subscribe();
      await subscribe(await signIn());
      await createTask();
      await delivery.run(after(-1));
      expect(send).not.toHaveBeenCalled();
      await Promise.all([delivery.run(after(0)), delivery.run(after(0))]);
      await delivery.run(after(MINUTE));
      expect(titles()).toEqual(['Task', 'Task']);
      const endpoints = send.mock.calls.map(([target]) => target.endpoint);
      expect(new Set(endpoints).size).toBe(2);
    });

    it('says what starts and when, and expires after a day', async () => {
      await subscribe();
      await agent
        .post('/events')
        .send({
          title: 'Meeting',
          startOn: DUE_ON,
          endOn: DUE_ON,
          time: { start: '09:00', end: '10:00', zone: 'UTC' },
          reminders: [30],
        })
        .expect(201);
      await delivery.run(after(8.5 * HOUR + 30_000));
      expect(send).toHaveBeenCalledExactlyOnceWith(
        expect.anything(),
        {
          type: 'event',
          id: expect.any(String) as string,
          title: 'Meeting',
          startOn: DUE_ON,
          startTime: '09:00',
        },
        24 * 3600 - 30,
      );
    });

    it('uses the time zone of each browser', async () => {
      await subscribe(agent, { timeZone: 'Asia/Tehran' });
      const berlin = await subscribe(await signIn(), {
        timeZone: 'Europe/Berlin',
      });
      // Midnight is at 22:00 or 23:00 UTC in Berlin, and earlier in Tehran.
      await createTask({ dueOn: day(2) });
      const midnight = Date.parse(`${day(2)}T00:00:00Z`);
      await delivery.run(new Date(midnight - 3.5 * HOUR));
      expect(send).toHaveBeenCalledTimes(1);
      await delivery.run(new Date(midnight));
      expect(send).toHaveBeenCalledTimes(2);
      expect(send.mock.lastCall?.[0].endpoint).toBe(berlin.endpoint);
    });

    it('leaves out what is dismissed, too old, or before the start', async () => {
      // Due at midnight today, before the browser subscribed.
      await createTask({ title: 'Before', dueOn: day(0) });
      const dismissed = await createTask({ title: 'Dismissed' });
      await createTask({ title: 'Old' });
      await subscribe();
      await delivery.run(new Date());
      await delivery.run(after(24 * HOUR));
      expect(send).not.toHaveBeenCalled();

      await db.execute(
        `update reminders set dismissed_through = '${after(0).toISOString()}' where task_id = '${dismissed}'`,
      );
      await delivery.run(after(24 * HOUR - 1));
      expect(titles()).toEqual(['Old']);
    });

    it('sends again after a change only when the time moved', async () => {
      await subscribe();
      const id = await createTask();
      await delivery.run(after(0));
      const change = (body: object) =>
        agent.patch(`/tasks/${id}`).send(body).expect(200);
      await change({ title: 'Renamed', reminders: [0] });
      await delivery.run(after(MINUTE));
      await change({ dueOn: day(2) });
      await delivery.run(after(2 * MINUTE));
      expect(titles()).toEqual(['Task']);
      await delivery.run(after(24 * HOUR));
      expect(titles()).toEqual(['Task', 'Renamed']);
    });

    it('stops with the session, also when it has only expired', async () => {
      await subscribe();
      await createTask();
      await db
        .update(sessions)
        .set({ expiresAt: after(0) })
        .where(eq(sessions.userId, userId));
      await delivery.run(after(0));
      expect(send).not.toHaveBeenCalled();
    });

    it('tries again after growing pauses, five times at most', async () => {
      await subscribe();
      await createTask();
      send
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce(429)
        .mockResolvedValue(503);
      const sentAt: number[] = [];
      for (const minute of [0, 0.9, 1, 5.9, 6, 20.9, 21, 80.9, 81, 300]) {
        const before = send.mock.calls.length;
        await delivery.run(after(minute * MINUTE));
        if (send.mock.calls.length > before) sentAt.push(minute);
      }
      expect(sentAt).toEqual([0, 1, 6, 21, 81]);
      expect(await db.select().from(pushDeliveries)).toMatchObject([
        { attempts: 5, lastError: '503', deliveredAt: null },
      ]);
    });

    it('does not try again when it succeeds or is refused', async () => {
      await subscribe();
      await createTask();
      send.mockResolvedValueOnce(503).mockResolvedValueOnce(201);
      await delivery.run(after(0));
      await delivery.run(after(MINUTE));
      await delivery.run(after(10 * HOUR));
      expect(send).toHaveBeenCalledTimes(2);
      expect(await db.select().from(pushDeliveries)).toMatchObject([
        { attempts: 2, lastError: null, deliveredAt: expect.any(Date) as Date },
      ]);

      await db.delete(pushDeliveries);
      send.mockClear().mockResolvedValueOnce(413);
      await delivery.run(after(0));
      await delivery.run(after(24 * HOUR - 1));
      expect(send).toHaveBeenCalledTimes(1);
      expect(await stored()).toHaveLength(1);
    });

    it('does not send again after a stop in the middle', async () => {
      await subscribe();
      await createTask();
      await delivery.run(after(0));
      // As if the server had stopped before it stored the result.
      await db.update(pushDeliveries).set({ deliveredAt: null });
      await delivery.run(after(HOUR));
      expect(send).toHaveBeenCalledTimes(1);
    });

    it.each([404, 410])('ends a subscription on %i', async (status) => {
      const gone = await subscribe();
      await subscribe(await signIn());
      await createTask();
      await createTask();
      send.mockImplementation(({ endpoint }) =>
        Promise.resolve(endpoint === gone.endpoint ? status : 201),
      );
      await delivery.run(after(0));
      expect(send).toHaveBeenCalledTimes(4);
      const left = await stored();
      expect(left).toHaveLength(1);
      expect(left[0].endpoint).not.toBe(gone.endpoint);
    });

    it('does not let a slow browser hold up the others', async () => {
      const slow = await subscribe();
      const fast = await subscribe(await signIn());
      await createTask();
      let answer = (_status: number) => {};
      send.mockImplementation(({ endpoint }) =>
        endpoint === slow.endpoint
          ? new Promise((resolve) => (answer = resolve))
          : Promise.resolve(201),
      );
      const run = delivery.run(after(0));
      const [{ id }] = await db
        .select()
        .from(pushSubscriptions)
        .where(eq(pushSubscriptions.endpoint, fast.endpoint));
      await vi.waitFor(async () => {
        const [row] = await db
          .select()
          .from(pushDeliveries)
          .where(eq(pushDeliveries.subscriptionId, id));
        expect(row?.deliveredAt).toBeInstanceOf(Date);
      });
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2));
      answer(201);
      await run;
    });

    it('removes old rows', async () => {
      await subscribe();
      await createTask();
      await delivery.run(after(0));
      await delivery.run(after(47 * HOUR));
      expect(await db.select().from(pushDeliveries)).toHaveLength(1);
      await delivery.run(after(49 * HOUR));
      expect(await db.select().from(pushDeliveries)).toEqual([]);
    });
  });
});
