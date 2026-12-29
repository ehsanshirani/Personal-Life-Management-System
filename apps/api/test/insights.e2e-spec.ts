import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { App } from 'supertest/types.js';
import { tasks, users } from '../src/db/schema.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

type Body = Record<string, unknown>;

const TODAY = '2026-12-29';

describe('Insights (e2e)', () => {
  let app: INestApplication<App>;
  let agent: Agent;
  let ownerId: string;

  /** Each test has its own user, so that the numbers are exact. */
  const signIn = async () => {
    const userId = randomUUID();
    const db = drizzle(testDatabaseUrl);
    await db.insert(users).values({ id: userId });
    await db.$client.end();
    return { ...(await createTestApp(userId)), userId };
  };

  beforeEach(async () => {
    ({ app, agent, userId: ownerId } = await signIn());
  });
  afterEach(async () => {
    await app.close();
  });

  describe('tasks', () => {
    const insights = async (query = '', from = agent) =>
      (
        await from
          .get(
            `/insights/tasks?until=${TODAY}&timeZone=Asia/Tehran${query && `&${query}`}`,
          )
          .expect(200)
      ).body as { weeks: Body[]; open: Body };
    /** The API always completes a task now, so older ones are written directly. */
    const insert = async (values: Partial<typeof tasks.$inferInsert>[]) => {
      const db = drizzle(testDatabaseUrl);
      await db
        .insert(tasks)
        .values(values.map((value) => ({ ownerId, title: 'Task', ...value })));
      await db.$client.end();
    };
    const done = (completedAt: string, dueOn: string | null = null) => ({
      status: 'done' as const,
      completedAt: new Date(completedAt),
      dueOn,
    });

    it('has eight weeks and only zeros without tasks', async () => {
      const { weeks, open } = await insights();
      expect(weeks).toHaveLength(8);
      expect(weeks[0]).toEqual({
        from: '2026-11-07',
        to: '2026-11-13',
        completed: 0,
        late: 0,
      });
      expect(weeks[7]).toMatchObject({ from: '2026-12-26', to: '2027-01-01' });
      expect(open).toEqual({
        total: 0,
        overdue: 0,
        undated: 0,
        byStatus: { todo: 0, in_progress: 0 },
        byPriority: { high: 0, normal: 0, low: 0 },
      });
    });

    it('counts completed and late tasks by the date in the zone', async () => {
      await insert([
        done('2026-12-18T20:29:00Z'), // Friday 23:59: too early.
        done('2026-12-18T20:30:00Z'),
        done('2026-12-25T20:29:00Z', '2026-12-25'),
        done('2026-12-25T20:30:00Z', '2026-12-25'),
        done('2027-01-01T20:30:00Z'), // The next Saturday.
        { status: 'canceled' },
      ]);
      const { weeks } = await insights('weeks=2');
      expect(weeks).toEqual([
        { from: '2026-12-19', to: '2026-12-25', completed: 2, late: 0 },
        { from: '2026-12-26', to: '2027-01-01', completed: 1, late: 1 },
      ]);
    });

    it('describes the open tasks like the views of the list', async () => {
      await insert([
        { dueOn: '2026-12-28', priority: 'high' },
        { dueOn: '2026-12-28', status: 'in_progress' },
        { dueOn: TODAY },
        { priority: 'low', startOn: '2026-01-01' },
        { status: 'canceled', dueOn: '2026-12-01' },
        done('2026-12-28T12:00:00Z', '2026-12-01'),
      ]);
      const { open } = await insights();
      expect(open).toEqual({
        total: 4,
        overdue: 2,
        undated: 1,
        byStatus: { todo: 3, in_progress: 1 },
        byPriority: { high: 1, normal: 2, low: 1 },
      });
      for (const [view, total] of [
        ['open', open.total],
        ['overdue', open.overdue],
      ]) {
        const { body } = await agent
          .get(`/tasks?view=${view as string}&today=${TODAY}`)
          .expect(200);
        expect(body).toMatchObject({ total });
      }
    });

    it('shows nothing of another owner', async () => {
      await insert([{}, done('2026-12-28T12:00:00Z')]);
      const other = await signIn();
      try {
        const { weeks, open } = await insights('weeks=1', other.agent);
        expect(weeks).toMatchObject([{ completed: 0 }]);
        expect(open.total).toBe(0);
      } finally {
        await other.app.close();
      }
    });

    it.each([
      '',
      `until=${TODAY}`,
      'timeZone=UTC',
      `until=${TODAY}&timeZone=Mars/Base`,
      'until=2026-02-30&timeZone=UTC',
      `until=${TODAY}&timeZone=UTC&weeks=0`,
      `until=${TODAY}&timeZone=UTC&weeks=27`,
      `until=${TODAY}&timeZone=UTC&from=2026-01-01`,
    ])('rejects the query "%s"', async (query) => {
      await agent.get(`/insights/tasks?${query}`).expect(400);
    });
  });

  describe('cash flow', () => {
    const createdId = async (path: string, body: Body) =>
      (
        (await agent.post(`/finance/${path}`).send(body).expect(201)).body as {
          id: string;
        }
      ).id;
    const account = (openingBalance: number, change: Body = {}) =>
      createdId('accounts', {
        name: 'Main',
        type: 'bank',
        currency: 'IRR',
        openingBalance,
        ...change,
      });
    const plan = (accountId: string, change: Body = {}) =>
      createdId('planned', {
        title: 'Rent',
        type: 'expense',
        accountId,
        amount: 100,
        startOn: '2026-11-26', // 5 Azar.
        recurrence: { frequency: 'monthly', calendar: 'jalali' },
        ...change,
      });
    const forecast = async (query = '', from = agent) =>
      (
        await from
          .get(`/insights/cash-flow?from=${TODAY}${query && `&${query}`}`)
          .expect(200)
      ).body as (Body & { months: Body[] })[];

    it('is empty without accounts', async () => {
      expect(await forecast()).toEqual([]);
    });

    it('starts from the current balance and the month of the date', async () => {
      const accountId = await account(1000);
      await createdId('transactions', {
        type: 'income',
        accountId,
        amount: 500,
        occurredOn: '2026-12-01',
      });
      await plan(accountId);

      const [irr] = await forecast();
      expect(irr).toMatchObject({
        currency: 'IRR',
        balance: 1500,
        dueCount: 7,
        // 5 Azar and 5 Dey.
        overdueCount: 2,
      });
      expect(irr.months).toHaveLength(6);
      expect(irr.months[0]).toEqual({
        from: '2026-12-22',
        to: '2027-01-20',
        income: 0,
        expense: 200,
        net: -200,
        debtIn: 0,
        debtOut: 0,
        exchanged: 0,
        balance: 1300,
      });
      expect(irr.months[5]).toMatchObject({ to: '2027-06-21', balance: 800 });

      const [gregorian] = await forecast('months=2&calendar=gregorian');
      expect(gregorian.months).toMatchObject([
        { from: '2026-12-01', to: '2026-12-31', balance: 1300 },
        { from: '2027-01-01', to: '2027-01-31', balance: 1200 },
      ]);
    });

    it('does not count a due date twice when it is settled', async () => {
      const accountId = await account(1000);
      const id = await plan(accountId);
      await agent
        .post(`/finance/planned/${id}/record`)
        .send({ dueOn: '2026-11-26', occurredOn: TODAY, amount: 130 })
        .expect(201);
      await agent
        .post(`/finance/planned/${id}/skip`)
        .send({ dueOn: '2026-12-26' })
        .expect(204);

      const [irr] = await forecast('months=2');
      expect(irr).toMatchObject({
        balance: 870,
        dueCount: 1,
        overdueCount: 0,
        months: [
          { expense: 0, balance: 870 },
          { expense: 100, balance: 770 },
        ],
      });
    });

    it('keeps debts and currencies apart', async () => {
      const main = await account(1000);
      const savings = await account(1000);
      const dollar = await account(5, { currency: 'USD' });
      const loan = await account(-5000, { type: 'debt' });
      const move = (accountId: string, toAccountId: string, change = {}) =>
        plan(accountId, {
          type: 'transfer',
          toAccountId,
          startOn: '2027-01-01',
          recurrence: null,
          ...change,
        });
      await move(main, savings);
      await move(main, loan, { amount: 300 });
      await move(main, dollar, { amount: 700, toAmount: 9 });

      expect(await forecast('months=1')).toMatchObject([
        {
          currency: 'IRR',
          balance: 2000,
          dueCount: 2,
          months: [
            { expense: 0, debtOut: 300, exchanged: -700, balance: 1000 },
          ],
        },
        {
          currency: 'USD',
          balance: 5,
          dueCount: 1,
          months: [{ exchanged: 9, balance: 14 }],
        },
      ]);
    });

    it('counts the plans of an archived account, but not its balance', async () => {
      await account(1000);
      const old = await account(8000);
      await plan(old, { startOn: TODAY, recurrence: null });
      await agent
        .patch(`/finance/accounts/${old}`)
        .send({ archived: true })
        .expect(200);
      expect(await forecast('months=1')).toMatchObject([
        { balance: 1000, months: [{ expense: 100, balance: 900 }] },
      ]);
    });

    it('shows nothing of another owner', async () => {
      await plan(await account(1000));
      const other = await signIn();
      try {
        expect(await forecast('', other.agent)).toEqual([]);
      } finally {
        await other.app.close();
      }
    });

    it.each([
      '',
      'from=2026-02-30',
      `from=${TODAY}&months=0`,
      `from=${TODAY}&months=13`,
      `from=${TODAY}&calendar=lunar`,
      `from=${TODAY}&until=2027-01-01`,
    ])('rejects the query "%s"', async (query) => {
      await agent.get(`/insights/cash-flow?${query}`).expect(400);
    });
  });
});
