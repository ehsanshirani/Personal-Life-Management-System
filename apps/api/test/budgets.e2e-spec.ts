import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { App } from 'supertest/types.js';
import { users } from '../src/db/schema.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

type Body = Record<string, unknown>;

// Azar, Dey, and Bahman 1405, each with its last day.
const AZAR = ['2026-11-22', '2026-12-21'] as const;
const DEY = ['2026-12-22', '2027-01-20'] as const;
const BAHMAN = ['2027-01-21', '2027-02-19'] as const;
type Month = typeof AZAR | typeof DEY | typeof BAHMAN;

describe('Budgets (e2e)', () => {
  let app: INestApplication<App>;
  let agent: Agent;
  let categoryId: string;

  const created = async (path: string, body: Body) =>
    ((await agent.post(path).send(body).expect(201)).body as { id: string }).id;
  const category = (name: string, kind = 'expense') =>
    created('/finance/categories', { name, kind });
  const account = (currency = 'IRR') =>
    created('/finance/accounts', { name: 'Main', type: 'bank', currency });
  const spend = (accountId: string, change: Body = {}) =>
    created('/finance/transactions', {
      type: 'expense',
      accountId,
      amount: 100,
      occurredOn: DEY[0],
      ...change,
    });
  const set = (month: Month, amount: unknown, change: Body = {}) =>
    agent.put('/finance/budgets').send({
      categoryId,
      currency: 'IRR',
      startsOn: month[0],
      amount,
      ...change,
    });
  const budgets = async ([from, to]: Month, by = agent) =>
    (await by.get(`/finance/budgets?from=${from}&to=${to}`).expect(200))
      .body as (Body & { amount: number })[];
  const limits = async () =>
    (await Promise.all([AZAR, DEY, BAHMAN].map((month) => budgets(month)))).map(
      ([budget]) => budget?.amount ?? null,
    );

  // Every test has its own user, because a list holds everything of one.
  beforeEach(async () => {
    const db = drizzle(testDatabaseUrl);
    const userId = randomUUID();
    await db.insert(users).values({ id: userId });
    await db.$client.end();
    ({ app, agent } = await createTestApp(userId));
    categoryId = await category('Food');
  });
  afterEach(async () => {
    await app.close();
  });

  it('holds from its month until it is changed', async () => {
    expect(await budgets(DEY)).toEqual([]);
    await set(DEY, 500).expect(204);
    await set(DEY, 500).expect(204);
    expect(await limits()).toEqual([null, 500, 500]);
    expect(await budgets(BAHMAN)).toEqual([
      {
        categoryId,
        currency: 'IRR',
        startsOn: DEY[0],
        nextStartsOn: null,
        amount: 500,
        spent: 0,
      },
    ]);

    await set(BAHMAN, 700).expect(204);
    expect(await limits()).toEqual([null, 500, 700]);
    expect(await budgets(DEY)).toMatchObject([{ nextStartsOn: BAHMAN[0] }]);

    // An earlier month does not change what was set for a later one.
    await set(AZAR, 300).expect(204);
    await set(DEY, 600).expect(204);
    expect(await limits()).toEqual([300, 600, 700]);
  });

  it('ends from a month on, and can start again', async () => {
    await set(AZAR, 300).expect(204);
    await set(DEY, null).expect(204);
    await set(DEY, null).expect(204);
    expect(await limits()).toEqual([300, null, null]);
    expect(await budgets(AZAR)).toMatchObject([{ nextStartsOn: DEY[0] }]);
    await set(BAHMAN, 400).expect(204);
    expect(await limits()).toEqual([300, null, 400]);
  });

  it('forgets an end that has no budget before it', async () => {
    await set(DEY, 500).expect(204);
    await set(BAHMAN, null).expect(204);
    await set(DEY, null).expect(204);
    await set(AZAR, 300).expect(204);
    expect(await limits()).toEqual([300, 300, 300]);
  });

  it('forgets such an end of the total budget too', async () => {
    const total = { categoryId: null };
    await set(DEY, 500, total).expect(204);
    await set(DEY, null, total).expect(204);
    await set(AZAR, 300, total).expect(204);
    expect(await limits()).toEqual([300, 300, 300]);
  });

  it('keeps one limit when requests come together', async () => {
    const total = { categoryId: null };
    await Promise.all([
      set(DEY, 500).expect(204),
      set(DEY, 500).expect(204),
      set(DEY, 900, total).expect(204),
      set(DEY, 900, total).expect(204),
    ]);
    expect(await budgets(DEY)).toMatchObject([
      { amount: 900 },
      { amount: 500 },
    ]);
  });

  it('counts the expenses of the category, the currency, and the month', async () => {
    const [rial, otherRial, dollar] = [
      await account(),
      await account(),
      await account('USD'),
    ];
    const other = await category('Rent');
    const income = await category('Salary', 'income');
    await set(DEY, 1000).expect(204);
    await set(DEY, 50, { currency: 'USD' }).expect(204);
    await set(DEY, 5000, { categoryId: null }).expect(204);

    await spend(rial, { categoryId, amount: 1 });
    await spend(otherRial, { categoryId, amount: 20, occurredOn: DEY[1] });
    await spend(rial, { categoryId, occurredOn: AZAR[1] });
    await spend(rial, { categoryId, occurredOn: BAHMAN[0] });
    await spend(dollar, { categoryId, amount: 60 });
    await spend(rial, { categoryId: other, amount: 300 });
    await spend(rial, { amount: 4000 });
    await spend(rial, { type: 'income', categoryId: income });
    await spend(rial, { type: 'transfer', toAccountId: otherRial });

    expect(await budgets(DEY)).toMatchObject([
      { categoryId: null, currency: 'IRR', amount: 5000, spent: 4321 },
      { categoryId, currency: 'IRR', amount: 1000, spent: 21 },
      { categoryId, currency: 'USD', amount: 50, spent: 60 },
    ]);
  });

  it('lists the total first, then by the name of the category', async () => {
    const bills = await category('Bills');
    const clothes = await category('Clothes');
    for (const id of [clothes, null, categoryId, bills]) {
      await set(DEY, 100, { categoryId: id }).expect(204);
    }
    expect((await budgets(DEY)).map((budget) => budget.categoryId)).toEqual([
      null,
      bills,
      clothes,
      categoryId,
    ]);
  });

  it('keeps the budget of an archived category, and deletes it with the category', async () => {
    const path = `/finance/categories/${categoryId}`;
    await set(DEY, 500).expect(204);
    await agent.patch(path).send({ archived: true }).expect(200);
    expect(await limits()).toEqual([null, 500, 500]);
    await agent.delete(path).expect(204);
    expect(await budgets(DEY)).toEqual([]);
  });

  it('refuses what is not valid', async () => {
    const income = await category('Salary', 'income');
    const refused: [unknown, Body?][] = [
      [0],
      [-1],
      [1.5],
      ['100'],
      [undefined],
      [10_000_000_000_001],
      [100, { categoryId: income }],
      [null, { categoryId: income }],
      [100, { categoryId: randomUUID() }],
      [100, { categoryId: undefined }],
      [100, { currency: 'GBP' }],
      [100, { startsOn: '2026-02-30' }],
      [100, { spent: 5 }],
    ];
    for (const [amount, change] of refused) {
      await set(DEY, amount, change).expect(400);
    }
    expect(await budgets(DEY)).toEqual([]);
    await set(DEY, 10_000_000_000_000).expect(204);

    for (const query of [
      '',
      '?from=2026-12-22',
      '?from=2026-12-22&to=2026-12-21',
    ]) {
      await agent.get(`/finance/budgets${query}`).expect(400);
    }
  });

  it('is separate for each user', async () => {
    await set(DEY, 500).expect(204);
    await set(DEY, 900, { categoryId: null }).expect(204);
    const other = await createTestApp();
    try {
      const body = { currency: 'IRR', startsOn: DEY[0], amount: 1 };
      await other.agent
        .put('/finance/budgets')
        .send({ ...body, categoryId })
        .expect(400);
      await other.agent
        .put('/finance/budgets')
        .send({ ...body, categoryId: null })
        .expect(204);
      expect(await budgets(DEY, other.agent)).toMatchObject([{ amount: 1 }]);
      expect(await budgets(DEY)).toMatchObject([
        { amount: 900 },
        { amount: 500 },
      ]);
    } finally {
      await other.app.close();
    }
  });
});
