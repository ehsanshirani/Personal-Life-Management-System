import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { App } from 'supertest/types.js';
import { users } from '../src/db/schema.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

type Body = Record<string, unknown>;
interface Account extends Body {
  id: string;
  balance: number;
}

const DAY = '2026-12-26';

describe('Debts (e2e)', () => {
  let app: INestApplication<App>;
  let agent: Agent;
  let bankId: string;

  const post = (body: Body) => agent.post('/finance/accounts').send(body);
  const created = async (body: Body) =>
    (await post(body).expect(201)).body as Account;
  const bank = async (currency = 'IRR') =>
    (await created({ name: 'Bank', type: 'bank', currency })).id;
  const debt = (change: Body = {}) => ({
    name: 'Friend',
    type: 'debt',
    currency: 'IRR',
    ...change,
  });
  const lent = (change: Body = {}) => ({
    direction: 'lent',
    accountId: bankId,
    amount: 700,
    occurredOn: DAY,
    ...change,
  });
  const balance = async (id: string) =>
    ((await agent.get(`/finance/accounts/${id}`).expect(200)).body as Account)
      .balance;
  const transactionsOf = async (accountId: string) =>
    (
      (
        await agent
          .get(`/finance/transactions?accountId=${accountId}`)
          .expect(200)
      ).body as { items: Body[] }
    ).items;

  beforeAll(async () => {
    ({ app, agent } = await createTestApp());
  });
  beforeEach(async () => {
    bankId = await bank();
  });
  afterAll(async () => {
    await app.close();
  });

  it('starts with what was owed before, in both directions', async () => {
    const theyOwe = await created(debt({ openingBalance: 500 }));
    expect(theyOwe).toMatchObject({ type: 'debt', balance: 500 });
    const userOwes = await created(debt({ openingBalance: -500 }));
    expect(userOwes.balance).toBe(-500);
    expect(await transactionsOf(theyOwe.id)).toEqual([]);
  });

  it('records the money that was lent or borrowed as a transfer', async () => {
    const lending = await created(debt({ transfer: lent() }));
    expect(lending).toMatchObject({ openingBalance: 0, balance: 700 });
    expect(await balance(bankId)).toBe(-700);
    expect(await transactionsOf(lending.id)).toMatchObject([
      {
        type: 'transfer',
        accountId: bankId,
        toAccountId: lending.id,
        amount: 700,
        toAmount: 700,
        occurredOn: DAY,
      },
    ]);

    const borrowing = await created(
      debt({ transfer: lent({ direction: 'borrowed', amount: 900 }) }),
    );
    expect(borrowing.balance).toBe(-900);
    expect(await balance(bankId)).toBe(200);
  });

  it('records both amounts between two currencies', async () => {
    const dollars = debt({ currency: 'USD', transfer: lent() });
    await post(dollars).expect(400);
    const { id } = await created({
      ...dollars,
      transfer: lent({ toAmount: 3 }),
    });
    expect(await balance(id)).toBe(3);
    expect(await balance(bankId)).toBe(-700);
  });

  it('is settled by transfers, which are neither income nor expense', async () => {
    const occurredOn = '2002-05-10';
    const { id } = await created(debt({ openingBalance: -1000 }));
    const record = (body: Body) =>
      agent
        .post('/finance/transactions')
        .send({ occurredOn, ...body })
        .expect(201);
    // The interest is an expense of the debt itself.
    await record({ type: 'expense', accountId: id, amount: 50 });
    await record({
      type: 'transfer',
      accountId: bankId,
      toAccountId: id,
      amount: 1050,
    });
    expect(await balance(id)).toBe(0);
    const { body } = await agent
      .get('/finance/summary?from=2002-05-01&to=2002-05-31')
      .expect(200);
    expect(body).toMatchObject({
      currencies: [{ currency: 'IRR', income: 0, expense: 50 }],
    });
  });

  it('settles an installment as a planned transfer', async () => {
    const { id } = await created(debt({ openingBalance: -1000 }));
    const plan = await agent
      .post('/finance/planned')
      .send({
        title: 'Loan',
        type: 'transfer',
        accountId: bankId,
        toAccountId: id,
        amount: 500,
        startOn: DAY,
        recurrence: {
          frequency: 'monthly',
          interval: 1,
          calendar: 'jalali',
          until: '2027-01-25',
        },
      })
      .expect(201);
    const path = `/finance/planned/${(plan.body as Account).id}`;
    for (const dueOn of [DAY, '2027-01-25']) {
      await agent
        .post(`${path}/record`)
        .send({ dueOn, occurredOn: dueOn, amount: 500 })
        .expect(201);
    }
    expect(await balance(id)).toBe(0);
    expect((await agent.get(path).expect(200)).body).toMatchObject({
      nextOn: null,
    });
  });

  it('has as many due dates as installments, also from a day 31', async () => {
    const { id } = await created(debt({ openingBalance: -700 }));
    const plan = await agent
      .post('/finance/planned')
      .send({
        title: 'Loan',
        type: 'transfer',
        accountId: bankId,
        toAccountId: id,
        amount: 100,
        startOn: '2026-09-22', // 31 Shahrivar 1405.
        recurrence: {
          frequency: 'monthly',
          calendar: 'jalali',
          until: '2027-03-20', // 29 Esfand, from lastInstallmentOn(startOn, 7).
        },
      })
      .expect(201);
    const { body } = await agent
      .get('/finance/planned/due?from=2026-09-01&to=2027-08-01')
      .expect(200);
    const dates = (body as { plannedId: string; dueOn: string }[])
      .filter(({ plannedId }) => plannedId === (plan.body as Account).id)
      .map(({ dueOn }) => dueOn);
    expect(dates).toEqual([
      '2026-09-22',
      '2026-10-22',
      '2026-11-21',
      '2026-12-21',
      '2027-01-20',
      '2027-02-19',
      '2027-03-20',
    ]);
  });

  it('records a retried request once', async () => {
    const id = randomUUID();
    const body = debt({ id, transfer: lent() });
    const [first, ...others] = await Promise.all(
      Array.from({ length: 10 }, () => post(body).expect(201)),
    );
    for (const other of others) expect(other.body).toEqual(first.body);
    await post(body).expect(201);
    expect(await balance(id)).toBe(700);
    expect(await balance(bankId)).toBe(-700);

    await post({ ...body, name: 'Other' }).expect(409);
    await post({ ...body, transfer: lent({ amount: 1 }) }).expect(409);
    await post({ ...body, transfer: lent({ direction: 'borrowed' }) }).expect(
      409,
    );
    expect(await transactionsOf(id)).toHaveLength(1);

    const plain = { id: randomUUID(), name: 'A', type: 'cash' };
    await post({ ...plain, currency: 'IRR' }).expect(201);
    await post({ ...plain, currency: 'IRR' }).expect(201);
    await post({ ...plain, currency: 'USD' }).expect(409);
  });

  it('stores nothing when the transfer is refused', async () => {
    const id = randomUUID();
    const send = (transfer: Body) => post(debt({ id, transfer })).expect(400);
    await send(lent({ accountId: randomUUID() }));
    await send(lent({ accountId: id }));
    await send(lent({ amount: 0 }));
    await send(lent({ toAmount: 1 }));
    await send(lent({ occurredOn: '2026-02-30' }));
    await agent.get(`/finance/accounts/${id}`).expect(404);
    await post({ ...debt({ transfer: lent() }), type: 'bank' }).expect(400);
  });

  it('never changes between a debt and a normal account', async () => {
    const { id } = await created(debt());
    const patch = (account: string, body: Body) =>
      agent.patch(`/finance/accounts/${account}`).send(body);
    await patch(id, { type: 'bank', name: 'No' }).expect(400);
    await patch(bankId, { type: 'debt' }).expect(400);
    await patch(randomUUID(), { type: 'debt' }).expect(404);
    await patch(bankId, { type: 'cash' }).expect(200);
    const { body } = await patch(id, { type: 'debt', name: 'New' }).expect(200);
    expect(body).toMatchObject({ type: 'debt', name: 'New' });
  });

  it('can be deleted only while nothing was recorded', async () => {
    const unused = await created(debt({ openingBalance: 10 }));
    await agent.delete(`/finance/accounts/${unused.id}`).expect(204);
    const used = await created(debt({ transfer: lent() }));
    await agent.delete(`/finance/accounts/${used.id}`).expect(409);
    await agent
      .patch(`/finance/accounts/${used.id}`)
      .send({ archived: true })
      .expect(200);
  });

  it('is separate from the debts of another user', async () => {
    const id = randomUUID();
    await created(debt({ id }));
    const db = drizzle(testDatabaseUrl);
    const userId = randomUUID();
    await db.insert(users).values({ id: userId });
    await db.$client.end();
    const other = await createTestApp(userId);
    try {
      const send = (body: Body) =>
        other.agent.post('/finance/accounts').send(body);
      const path = `/finance/accounts/${id}`;
      await other.agent.get(path).expect(404);
      await other.agent.patch(path).send({ type: 'debt' }).expect(404);
      await send(debt({ id })).expect(409);
      // The money cannot come from an account of somebody else.
      await send(debt({ transfer: lent() })).expect(400);
      const list = await other.agent.get('/finance/accounts').expect(200);
      expect(list.body).toEqual([]);
    } finally {
      await other.app.close();
    }
  });
});
