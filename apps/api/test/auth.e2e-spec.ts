import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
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
