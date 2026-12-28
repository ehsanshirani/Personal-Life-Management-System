import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { App } from 'supertest/types.js';
import { users } from '../src/db/schema.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

type Body = Record<string, unknown>;
interface Month {
  from: string;
  to: string;
  currencies: Body[];
}

// Dey 1405 is from 2026-12-22 to 2027-01-20.
const LAST_DAY_OF_AZAR = '2026-12-21';
const FIRST_DAY_OF_DEY = '2026-12-22';
const LAST_DAY_OF_DEY = '2027-01-20';
const FIRST_DAY_OF_BAHMAN = '2027-01-21';

describe('Monthly report (e2e)', () => {
  let app: INestApplication<App>;
  let agent: Agent;

  /** Each test has its own user, so that the totals are exact. */
  const signIn = async () => {
    const userId = randomUUID();
    const db = drizzle(testDatabaseUrl);
    await db.insert(users).values({ id: userId });
    await db.$client.end();
    return createTestApp(userId);
  };
  const createdId = async (path: string, body: Body) =>
    (
      (await agent.post(`/finance/${path}`).send(body).expect(201)).body as {
        id: string;
      }
    ).id;
  const account = (currency = 'IRR') =>
    createdId('accounts', { name: 'Main', type: 'bank', currency });
  const add = (accountId: string, occurredOn: string, change: Body = {}) =>
    createdId('transactions', {
      type: 'expense',
      accountId,
      amount: 100,
      occurredOn,
      ...change,
    });
  const report = async (query: string, from = agent) =>
    (await from.get(`/finance/reports/monthly?${query}`).expect(200))
      .body as Month[];

  beforeEach(async () => {
    ({ app, agent } = await signIn());
  });
  afterEach(async () => {
    await app.close();
  });

  it('has six Jalali months by default, also without transactions', async () => {
    const months = await report(`until=${LAST_DAY_OF_DEY}`);
    expect(months).toHaveLength(6);
    // Mordad to Dey 1405.
    expect(months[0]).toEqual({
      from: '2026-07-23',
      to: '2026-08-22',
      currencies: [],
    });
    expect(months[5]).toEqual({
      from: FIRST_DAY_OF_DEY,
      to: LAST_DAY_OF_DEY,
      currencies: [],
    });
  });

  it('puts each day in its own month', async () => {
    const accountId = await account();
    await add(accountId, '2026-11-21', { amount: 1 }); // Aban: too early.
    await add(accountId, LAST_DAY_OF_AZAR, { amount: 20 });
    await add(accountId, FIRST_DAY_OF_DEY, { amount: 300 });
    await add(accountId, LAST_DAY_OF_DEY, { amount: 4000 });
    await add(accountId, FIRST_DAY_OF_BAHMAN, { amount: 50000 });

    const expenses = async (query: string) =>
      (await report(query)).map(({ currencies }) => currencies[0]?.expense);
    expect(await expenses(`until=${FIRST_DAY_OF_DEY}&months=2`)).toEqual([
      20, 4300,
    ]);
    // November, December, and January.
    expect(
      await expenses(`until=${LAST_DAY_OF_DEY}&months=3&calendar=gregorian`),
    ).toEqual([1, 320, 54000]);
  });

  it('has the same numbers as the summary of each month', async () => {
    const rial = await account();
    const dollar = await account('USD');
    const food = await createdId('categories', {
      name: 'Food',
      kind: 'expense',
    });
    const salary = await createdId('categories', {
      name: 'Salary',
      kind: 'income',
    });
    for (const day of ['2026-10-25', LAST_DAY_OF_AZAR, FIRST_DAY_OF_DEY]) {
      await add(rial, day, { categoryId: food, amount: 700 });
      await add(rial, day, { categoryId: food, amount: 50 });
      await add(rial, day);
      await add(rial, day, {
        type: 'income',
        categoryId: salary,
        amount: 9000,
      });
    }
    await add(dollar, FIRST_DAY_OF_DEY, { amount: 3 });
    await add(rial, FIRST_DAY_OF_DEY, {
      type: 'transfer',
      toAccountId: dollar,
      toAmount: 5,
    });

    const months = await report(`until=${LAST_DAY_OF_DEY}&months=12`);
    expect(months).toHaveLength(12);
    for (const month of months) {
      const { body } = await agent
        .get(`/finance/summary?from=${month.from}&to=${month.to}`)
        .expect(200);
      expect(month).toEqual(body);
    }
    // Currencies stay apart, and the transfer is not counted.
    expect(months[11].currencies).toMatchObject([
      { currency: 'IRR', income: 9000, expense: 850, net: 8150 },
      { currency: 'USD', income: 0, expense: 3, net: -3 },
    ]);
  });

  it('leaves out a month that has only transfers', async () => {
    const accountId = await account();
    await add(accountId, FIRST_DAY_OF_DEY, {
      type: 'transfer',
      toAccountId: await account(),
    });
    const [month] = await report(`until=${FIRST_DAY_OF_DEY}&months=1`);
    expect(month.currencies).toEqual([]);
  });

  it('shows nothing of another owner', async () => {
    await add(await account(), FIRST_DAY_OF_DEY);
    const other = await signIn();
    try {
      const [month] = await report(
        `until=${FIRST_DAY_OF_DEY}&months=1`,
        other.agent,
      );
      expect(month.currencies).toEqual([]);
    } finally {
      await other.app.close();
    }
  });

  it.each([
    '',
    'until=2026-02-30',
    'until=1405-10-01',
    'until=2026-12-22&months=0',
    'until=2026-12-22&months=25',
    'until=2026-12-22&months=1.5',
    'until=2026-12-22&calendar=lunar',
    'until=2026-12-22&from=2026-01-01',
  ])('rejects the query "%s"', async (query) => {
    await agent.get(`/finance/reports/monthly?${query}`).expect(400);
  });
});
