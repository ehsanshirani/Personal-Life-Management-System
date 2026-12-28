import { randomUUID } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AuthService } from '../src/auth/auth.service.js';
import { LoginLimiter } from '../src/auth/login-limiter.js';
import { hashPassword } from '../src/auth/password.js';
import { sessions, users } from '../src/db/schema.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

const user = {
  id: randomUUID(),
  email: 'user@example.com',
  password: 'test password',
};
const credentials = { email: user.email, password: user.password };

describe('Authentication (e2e)', () => {
  const db = drizzle(testDatabaseUrl);
  let app: INestApplication<App>;
  let owner: Agent;

  const http = () => request(app.getHttpServer());
  const login = async () => {
    const response = await http()
      .post('/auth/login')
      .send(credentials)
      .expect(204);
    const [cookie] = response.get('Set-Cookie') ?? [];
    return { header: cookie, pair: cookie.split(';')[0] };
  };

  beforeAll(async () => {
    await db.insert(users).values({
      id: user.id,
      email: user.email,
      passwordHash: await hashPassword(user.password),
    });
    ({ app, agent: owner } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
    await db.$client.end();
  });

  it.each([
    '/finance/accounts',
    '/finance/categories',
    '/finance/transactions',
    '/finance/summary',
    '/tasks',
    '/events',
    '/reminders',
    '/notes',
    '/export/data.json',
    '/export/transactions.csv',
  ])('keeps %s closed without a session', async (path) => {
    await http().get(path).expect(401);
    await http()
      .post(path)
      .send({})
      .expect((response) => {
        // A route that does not exist answers 404 before the guard runs.
        expect([401, 404]).toContain(response.status);
      });
    await http().get(path).set('Authorization', 'Bearer wrong').expect(401);
    await http().get(path).set('Cookie', 'plms_session=wrong').expect(401);
  });

  it('signs a browser in with a protected cookie and out again', async () => {
    const { header, pair } = await login();
    expect(header).toMatch(/HttpOnly/);
    expect(header).toMatch(/Secure/);
    expect(header).toMatch(/SameSite=Lax/);

    await http().get('/finance/accounts').set('Cookie', pair).expect(200, []);
    await http().post('/auth/logout').set('Cookie', pair).expect(204);
    await http().get('/finance/accounts').set('Cookie', pair).expect(401);
  });

  it('gives the mobile app a token', async () => {
    const { body } = await http()
      .post('/auth/token')
      .send({ ...credentials, email: ' User@Example.com ' })
      .expect(201);
    const { token } = body as { token: string };
    const bearer = `Bearer ${token}`;
    await http()
      .get('/finance/accounts')
      .set('Authorization', bearer)
      .expect(200, []);
    // Only a hash is stored.
    const stored = await db.select().from(sessions);
    expect(JSON.stringify(stored)).not.toContain(token);
  });

  it('answers a wrong password and an unknown email alike', async () => {
    const attempt = (body: object) =>
      http().post('/auth/login').send(body).expect(401);
    const wrong = await attempt({ ...credentials, password: 'other' });
    const unknown = await attempt({ ...credentials, email: 'x@example.com' });
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.get('Set-Cookie')).toBeUndefined();
    await http().post('/auth/login').send({ email: user.email }).expect(400);
  });

  it('ends a session when it expires', async () => {
    const { pair } = await login();
    await db
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(sessions.userId, user.id));
    await http().get('/tasks?today=2026-12-28').set('Cookie', pair).expect(401);
  });

  it('refuses changes that another site asks a browser for', async () => {
    const { pair } = await login();
    const change = (site: string) =>
      http()
        .post('/tasks')
        .set('Cookie', pair)
        .set('Sec-Fetch-Site', site)
        .send({ title: 'x' });
    await change('cross-site').expect(403);
    await change('same-site').expect(403);
    await change('same-origin').expect(201);
  });

  it('does not show or change the data of another user', async () => {
    const { pair } = await login();
    const { body } = await owner
      .post('/tasks')
      .send({ title: 'Private', dueOn: '2026-12-28' })
      .expect(201);
    const path = `/tasks/${(body as { id: string }).id}`;
    await owner.get(path).expect(200);
    await http().get(path).set('Cookie', pair).expect(404);
    await http().delete(path).set('Cookie', pair).expect(404);
  });

  // Each check of a password is slow on purpose.
  describe('changing the password', { timeout: 20_000 }, () => {
    const NEW_PASSWORD = 'another password';
    const valid = {
      currentPassword: user.password,
      newPassword: NEW_PASSWORD,
    };
    const newSession = async () =>
      `plms_session=${(await app.get(AuthService).createSession(user.id)).token}`;
    const change = (cookie: string, body: object) =>
      http().put('/auth/password').set('Cookie', cookie).send(body);
    const isSignedIn = async (cookie: string) =>
      (await http().get('/finance/accounts').set('Cookie', cookie)).status ===
      200;
    const storedHash = async () => {
      const [{ passwordHash }] = await db
        .select({ passwordHash: users.passwordHash })
        .from(users)
        .where(eq(users.id, user.id));
      return passwordHash!;
    };
    let hash: string;

    beforeAll(async () => {
      hash = await storedHash();
    });
    afterEach(async () => {
      app.get(LoginLimiter).succeed('127.0.0.1');
      await db
        .update(users)
        .set({ passwordHash: hash })
        .where(eq(users.id, user.id));
    });

    it('ends all other sessions of the user and keeps this one', async () => {
      const [mine, other] = [await newSession(), await newSession()];
      await change(mine, valid).expect(204);

      expect(await isSignedIn(mine)).toBe(true);
      expect(await isSignedIn(other)).toBe(false);
      await owner.get('/finance/accounts').expect(200);
      await http().post('/auth/token').send(credentials).expect(401);
      await http()
        .post('/auth/token')
        .send({ ...credentials, password: NEW_PASSWORD })
        .expect(201);
    });

    it('changes nothing when the current password is wrong', async () => {
      const [mine, other] = [await newSession(), await newSession()];
      await change(mine, { ...valid, currentPassword: 'other' }).expect(403);
      expect(await isSignedIn(mine)).toBe(true);
      expect(await isSignedIn(other)).toBe(true);
      expect(await storedHash()).toBe(hash);
    });

    it('lets only one of two changes at the same time win', async () => {
      const cookies = [await newSession(), await newSession()];
      const statuses = (
        await Promise.all(cookies.map((cookie) => change(cookie, valid)))
      ).map(({ status }) => status);
      expect(statuses).toContain(204);
      expect(statuses).toContain(403);
      expect(await Promise.all(cookies.map(isSignedIn))).toEqual(
        statuses.map((status) => status === 204),
      );
    });

    it('leaves no session for a sign-in with the old password that comes just before', async () => {
      const passwordHash = await hashPassword(NEW_PASSWORD);
      let signIn!: Promise<number>;
      await db.transaction(async (tx) => {
        await tx
          .update(users)
          .set({ passwordHash })
          .where(eq(users.id, user.id));
        // It still reads the old hash, and must wait for the change to finish.
        signIn = http()
          .post('/auth/token')
          .send(credentials)
          .then(({ status }) => status);
        await Promise.race([signIn, setTimeout(2000)]);
      });
      expect(await signIn).toBe(401);
    });

    it('refuses a weak password and a request without a session', async () => {
      const cookie = await newSession();
      const bodies = [
        { ...valid, newPassword: '123456789' },
        { ...valid, newPassword: 'x'.repeat(201) },
        { newPassword: NEW_PASSWORD },
        { ...valid, email: 'x@example.com' },
      ];
      for (const body of bodies) await change(cookie, body).expect(400);
      await http().put('/auth/password').send(valid).expect(401);
      expect(await storedHash()).toBe(hash);
    });

    it('refuses a user who has no password', async () => {
      await owner.put('/auth/password').send(valid).expect(403);
    });

    it('shares the limit against guessing with signing in', async () => {
      const cookie = await newSession();
      const guess = { ...valid, currentPassword: 'guess' };
      const responses = await Promise.all(
        Array.from({ length: 11 }, () => change(cookie, guess)),
      );
      const count = (status: number) =>
        responses.filter((response) => response.status === status).length;
      expect([count(403), count(429)]).toEqual([10, 1]);
      await http().post('/auth/token').send(credentials).expect(429);
    });
  });

  it('stops guessing, also when the guesses come together', async () => {
    await login();
    const guess = { ...credentials, password: 'guess' };
    const responses = await Promise.all(
      Array.from({ length: 12 }, () => http().post('/auth/token').send(guess)),
    );
    const count = (status: number) =>
      responses.filter((response) => response.status === status).length;
    expect([count(401), count(429)]).toEqual([10, 2]);
    // The right password waits as well.
    await http().post('/auth/token').send(credentials).expect(429);
    // Nobody gets around it by claiming another address.
    await http()
      .post('/auth/token')
      .set('X-Forwarded-For', '203.0.113.7')
      .send(credentials)
      .expect(429);
  }, 20_000);
});
