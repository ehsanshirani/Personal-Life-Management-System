import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { App } from 'supertest/types.js';
import { hashPassword } from '../src/auth/password.js';
import { budgets, notes, users } from '../src/db/schema.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

// Other tests run at the same time and can wait for the same lock.
vi.hoisted(() => {
  process.env.DATABASE_URL += '?application_name=export_test';
});

type Row = Record<string, unknown> & { id: string };
type Data = Record<string, Row[]>;

describe('Export (e2e)', () => {
  const db = drizzle(testDatabaseUrl);
  const ownerId = randomUUID();
  let app: INestApplication<App>;
  let agent: Agent;
  let other: { app: INestApplication<App>; agent: Agent };

  const created = async (path: string, body: object, as = agent) =>
    (await as.post(path).send(body).expect(201)).body as Row;
  const csvLines = async (query = '') => {
    const { text } = await agent
      .get(`/export/transactions.csv${query}`)
      .expect(200);
    return text.split('\r\n').slice(1, -1);
  };

  beforeAll(async () => {
    const strangerId = randomUUID();
    await db.insert(users).values([
      {
        id: ownerId,
        email: 'export@example.com',
        passwordHash: await hashPassword('secret password'),
      },
      { id: strangerId },
    ]);
    ({ app, agent } = await createTestApp(ownerId));
    other = await createTestApp(strangerId);

    const account = (name: string, currency: string, as?: Agent) =>
      created('/finance/accounts', { name, type: 'bank', currency }, as);
    const bank = await account('\u0628\u0627\u0646\u06a9', 'IRR');
    const card = await account('=Card', 'USD');
    const food = await created('/finance/categories', {
      name: 'Food, drinks',
      kind: 'expense',
    });

    const transaction = (body: object) =>
      created('/finance/transactions', { accountId: bank.id, ...body });
    await transaction({
      type: 'transfer',
      amount: 9000,
      toAccountId: card.id,
      toAmount: 1050,
      occurredOn: '2026-12-29',
    });
    await transaction({
      type: 'expense',
      amount: 2500,
      categoryId: food.id,
      occurredOn: '2026-03-20',
      description: 'Tea',
    });
    await transaction({
      type: 'income',
      amount: 70_000,
      occurredOn: '2026-03-21',
    });

    await created('/finance/planned', {
      title: 'Rent',
      type: 'expense',
      accountId: bank.id,
      amount: 5000,
      startOn: '2027-01-01',
      reminders: [0],
    });
    await created('/tasks', { title: 'Task' });
    await created('/events', {
      title: 'Event',
      startOn: '2026-12-29',
      endOn: '2026-12-29',
    });
    await db.insert(budgets).values({
      ownerId,
      currency: 'IRR',
      startsOn: '2026-12-22',
      amount: 100_000,
    });
    await db.insert(notes).values({ ownerId, title: 'Note', tags: ['home'] });

    const strange = await account('Stranger', 'IRR', other.agent);
    await created(
      '/finance/transactions',
      {
        type: 'income',
        accountId: strange.id,
        amount: 1,
        occurredOn: '2026-12-29',
        description: 'Stranger',
      },
      other.agent,
    );
    await db.insert(notes).values({ ownerId: strangerId, title: 'Stranger' });
  });

  afterAll(async () => {
    await app.close();
    await other.app.close();
    await db.$client.end();
  });

  it('downloads all data of the owner as JSON', async () => {
    const response = await agent.get('/export/data.json').expect(200);
    expect(response.get('Content-Type')).toMatch(/^application\/json/);
    expect(response.get('Content-Disposition')).toMatch(
      /^attachment; filename=plms-data-\d{4}-\d\d-\d\d\.json$/,
    );
    expect(response.get('Cache-Control')).toBe('no-store');

    const { version, exportedAt, ...data } = response.body as Data & {
      version: unknown;
      exportedAt: unknown;
    };
    expect(version).toBe(1);
    expect(exportedAt).toEqual(expect.any(String));
    const counts = Object.entries(data).map(([name, rows]) => [
      name,
      rows.length,
    ]);
    expect(counts).toEqual([
      ['accounts', 2],
      ['categories', 1],
      ['budgets', 1],
      ['plannedTransactions', 1],
      ['transactions', 3],
      ['tasks', 1],
      ['events', 1],
      ['reminders', 1],
      ['notes', 1],
    ]);
    // Also what the interface does not show.
    expect(data.plannedTransactions[0]).toHaveProperty('settledThrough', null);
    expect(data.notes[0]).toMatchObject({ title: 'Note', tags: ['home'] });
  });

  it('has nothing of the user, the password, or another owner', async () => {
    const { text } = await agent.get('/export/data.json').expect(200);
    for (const hidden of [
      ownerId,
      'ownerId',
      'export@example.com',
      'scrypt',
      'tokenHash',
      'Stranger',
    ]) {
      expect(text).not.toContain(hidden);
    }
  });

  it('reads all tables in one snapshot', async () => {
    let download!: Promise<Data>;
    await db.transaction(async (tx) => {
      // The notes are read last, so the export stops there halfway.
      await tx.execute(sql`lock table ${notes}`);
      download = agent
        .get('/export/data.json')
        .then(({ body }) => body as Data);
      await vi.waitFor(
        async () => {
          const { rows } = await tx.execute(
            sql`select 1 from pg_locks join pg_stat_activity using (pid) where relation = 'notes'::regclass and not granted and application_name = 'export_test'`,
          );
          expect(rows).toHaveLength(1);
        },
        { timeout: 4000 },
      );
      await tx.insert(notes).values({ ownerId, title: 'Too late' });
    });
    expect((await download).notes.map(({ title }) => title)).toEqual(['Note']);
    await db.delete(notes).where(eq(notes.title, 'Too late'));
  });

  it('downloads the transactions as CSV, from the oldest', async () => {
    const response = await agent.get('/export/transactions.csv').expect(200);
    expect(response.get('Content-Type')).toBe('text/csv; charset=utf-8');
    expect(response.get('Content-Disposition')).toMatch(
      /^attachment; filename=plms-transactions-\d{4}-\d\d-\d\d\.csv$/,
    );
    expect(response.get('Cache-Control')).toBe('no-store');
    expect(response.text.startsWith('\ufeffdate,jalali_date,')).toBe(true);
    const bank = '\u0628\u0627\u0646\u06a9';
    expect(await csvLines()).toEqual([
      `2026-03-20,1404-12-29,expense,2500,IRR,${bank},,,,"Food, drinks",Tea`,
      `2026-03-21,1405-01-01,income,70000,IRR,${bank},,,,,`,
      `2026-12-29,1405-10-08,transfer,9000,IRR,${bank},'=Card,10.50,USD,,`,
    ]);
  });

  it('limits the CSV to a range that includes both ends', async () => {
    const dates = async (query: string) =>
      (await csvLines(query)).map((line) => line.slice(0, 10));
    expect(await dates('?from=2026-03-21&to=2026-12-29')).toEqual([
      '2026-03-21',
      '2026-12-29',
    ]);
    expect(await dates('?to=2026-03-20')).toEqual(['2026-03-20']);
    expect(await dates('?from=2026-12-30')).toEqual([]);
  });

  it.each([
    '?from=2026-13-01',
    '?to=2026-02-29',
    // PostgreSQL has no year 0.
    '?from=0000-01-01',
    '?from=2026-02-02&to=2026-02-01',
    '?year=1405',
  ])('refuses %s', async (query) => {
    await agent.get(`/export/transactions.csv${query}`).expect(400);
  });
});
