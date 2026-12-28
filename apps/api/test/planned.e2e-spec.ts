import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { App } from 'supertest/types.js';
import { users } from '../src/db/schema.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

type Body = Record<string, unknown>;
interface Planned extends Body {
  id: string;
  nextOn: string | null;
}

const MONTHLY = {
  frequency: 'monthly',
  interval: 1,
  calendar: 'jalali',
  until: null,
};
// 5 Dey, 5 Bahman, and 5 Esfand 1405.
const [FIRST, SECOND, THIRD] = ['2026-12-26', '2027-01-25', '2027-02-24'];

describe('Planned transactions (e2e)', () => {
  let app: INestApplication<App>;
  let agent: Agent;
  let accountId: string;

  const created = async (path: string, body: Body) =>
    (await agent.post(path).send(body).expect(201)).body as Planned;
  const account = async (currency = 'IRR') =>
    (
      await created('/finance/accounts', {
        name: 'Main',
        type: 'bank',
        currency,
      })
    ).id;
  const rent = (change: Body = {}) => ({
    title: 'Rent',
    type: 'expense',
    accountId,
    amount: 5000,
    startOn: FIRST,
    recurrence: MONTHLY,
    ...change,
  });
  const plan = (change?: Body) => created('/finance/planned', rent(change));
  const nextOn = async (id: string) =>
    ((await agent.get(`/finance/planned/${id}`).expect(200)).body as Planned)
      .nextOn;
  const record = (id: string, dueOn: string, change: Body = {}) =>
    agent
      .post(`/finance/planned/${id}/record`)
      .send({ dueOn, occurredOn: dueOn, amount: 5000, ...change });
  const skip = (id: string, dueOn: string) =>
    agent.post(`/finance/planned/${id}/skip`).send({ dueOn });
  const balance = async () =>
    (
      (await agent.get(`/finance/accounts/${accountId}`).expect(200)).body as {
        balance: number;
      }
    ).balance;

  beforeAll(async () => {
    ({ app, agent } = await createTestApp());
  });
  beforeEach(async () => {
    accountId = await account();
  });
  afterAll(async () => {
    await app.close();
  });

  it('changes no balance until it is recorded', async () => {
    const { id, ...planned } = await plan();
    expect(planned).toEqual({
      ...rent(),
      toAccountId: null,
      toAmount: null,
      categoryId: null,
      nextOn: FIRST,
      reminders: [],
    });
    expect(await balance()).toBe(0);

    // The amount and the day of the payment can differ from the plan.
    const { body } = await record(id, FIRST, {
      amount: 5200,
      occurredOn: '2026-12-28',
    }).expect(201);
    expect(body).toMatchObject({
      type: 'expense',
      amount: 5200,
      occurredOn: '2026-12-28',
      description: 'Rent',
    });
    expect(await balance()).toBe(-5200);
    expect(await nextOn(id)).toBe(SECOND);
  });

  it('settles a due date once, also when requests come together', async () => {
    const { id } = await plan();
    const statuses = (
      await Promise.all([record(id, FIRST), record(id, FIRST)])
    ).map(({ status }) => status);
    expect(statuses.toSorted((a, b) => a - b)).toEqual([201, 409]);

    const transaction = { id: randomUUID() };
    const [first, retry] = await Promise.all([
      record(id, SECOND, transaction).expect(201),
      record(id, SECOND, transaction).expect(201),
    ]);
    expect(retry.body).toEqual(first.body);
    await record(id, SECOND, { ...transaction, amount: 1 }).expect(409);
    await record(id, THIRD, transaction).expect(409);
    expect(await nextOn(id)).toBe(THIRD);
    expect(await balance()).toBe(-10_000);
  });

  it('skips a due date without a transaction', async () => {
    const { id } = await plan();
    await skip(id, SECOND).expect(409);
    await skip(id, FIRST).expect(204);
    await skip(id, FIRST).expect(409);
    expect(await nextOn(id)).toBe(SECOND);
    expect(await balance()).toBe(0);
  });

  it('opens the due date again when its transaction is deleted', async () => {
    const { id } = await plan();
    const pay = async (dueOn: string) =>
      ((await record(id, dueOn).expect(201)).body as { id: string }).id;
    const undo = (transaction: string) =>
      agent.delete(`/finance/transactions/${transaction}`).expect(204);

    const [first, second] = [await pay(FIRST), await pay(SECOND)];
    // An older one stays settled.
    await undo(first);
    expect(await nextOn(id)).toBe(THIRD);
    await undo(second);
    expect(await nextOn(id)).toBe(SECOND);
    await pay(SECOND);
    expect(await nextOn(id)).toBe(THIRD);
  });

  it('ends after the last date, or after the only one', async () => {
    const until = await plan({ recurrence: { ...MONTHLY, until: SECOND } });
    await skip(until.id, FIRST).expect(204);
    await skip(until.id, SECOND).expect(204);
    expect(await nextOn(until.id)).toBeNull();

    const once = await plan({ recurrence: null });
    await record(once.id, FIRST).expect(201);
    expect(await nextOn(once.id)).toBeNull();
    await record(once.id, FIRST).expect(409);
  });

  it('keeps what is settled on an edit, and starts again on a new date', async () => {
    const { id } = await plan();
    await record(id, FIRST).expect(201);
    const replace = async (change: Body) =>
      (
        (
          await agent
            .put(`/finance/planned/${id}`)
            .send(rent(change))
            .expect(200)
        ).body as Planned
      ).nextOn;
    expect(await replace({ title: 'New rent' })).toBe(SECOND);
    expect(await replace({ startOn: '2027-01-30' })).toBe('2027-01-30');
  });

  it('lists by the next due date, with finished ones last', async () => {
    const finished = await plan({ recurrence: null, startOn: '2020-01-01' });
    await skip(finished.id, '2020-01-01').expect(204);
    const later = await plan({ startOn: '2020-03-01' });
    const sooner = await plan({ startOn: '2020-02-01' });
    const { body } = await agent.get('/finance/planned').expect(200);
    const ids = (body as Planned[]).map(({ id }) => id);
    expect(ids.slice(0, 2)).toEqual([sooner.id, later.id]);
    expect(ids.indexOf(finished.id)).toBeGreaterThan(ids.indexOf(later.id));
  });

  describe('due dates', () => {
    const due = async (from: string, to: string, id: string) => {
      const { body } = await agent
        .get(`/finance/planned/due?from=${from}&to=${to}`)
        .expect(200);
      return (body as { plannedId: string; dueOn: string }[])
        .filter(({ plannedId }) => plannedId === id)
        .map(({ dueOn }) => dueOn);
    };

    it('lists every open one in the range, with both ends', async () => {
      const { id } = await plan();
      expect(await due(FIRST, THIRD, id)).toEqual([FIRST, SECOND, THIRD]);
      expect(await due('2026-12-27', '2027-02-23', id)).toEqual([SECOND]);
      expect(await due('2026-12-01', '2026-12-25', id)).toEqual([]);
    });

    it('leaves out what is recorded or skipped', async () => {
      const { id } = await plan();
      await record(id, FIRST).expect(201);
      expect(await due(FIRST, THIRD, id)).toEqual([SECOND, THIRD]);
      await skip(id, SECOND).expect(204);
      expect(await due(FIRST, THIRD, id)).toEqual([THIRD]);
      // The whole range is settled.
      expect(await due(FIRST, SECOND, id)).toEqual([]);
    });

    it('stops at the last date, and lists a single one once', async () => {
      const ending = await plan({ recurrence: { ...MONTHLY, until: SECOND } });
      expect(await due(FIRST, THIRD, ending.id)).toEqual([FIRST, SECOND]);
      const single = await plan({ recurrence: null });
      expect(await due(FIRST, THIRD, single.id)).toEqual([FIRST]);
    });

    it('sorts the dates of different plans together', async () => {
      const late = await plan({ title: 'A', startOn: '2031-05-20' });
      const early = await plan({ title: 'B', startOn: '2031-05-10' });
      const ids = [late.id, early.id];
      const { body } = await agent
        .get('/finance/planned/due?from=2031-05-01&to=2031-06-15')
        .expect(200);
      const dates = body as { plannedId: string; dueOn: string }[];
      expect(dates.map(({ dueOn }) => dueOn)).toEqual(
        dates.map(({ dueOn }) => dueOn).toSorted(),
      );
      expect(
        dates
          .filter(({ plannedId }) => ids.includes(plannedId))
          .map(({ plannedId }) => plannedId),
      ).toEqual([early.id, late.id, early.id]);
    });

    it.each([
      '',
      '?from=2026-01-01',
      '?from=2026-01-02&to=2026-01-01',
      '?from=2026-02-30&to=2026-03-01',
      '?from=2026-01-01&to=2027-01-02',
      '?from=2026-01-01&to=2026-01-31&extra=1',
    ])('refuses the range "%s"', async (query) => {
      await agent.get(`/finance/planned/due${query}`).expect(400);
    });

    it('accepts one year', async () => {
      await agent
        .get('/finance/planned/due?from=2026-01-01&to=2027-01-01')
        .expect(200);
    });
  });

  it('records a transfer between two currencies with both amounts', async () => {
    const toAccountId = await account('USD');
    const transfer = { type: 'transfer', toAccountId };
    await agent.post('/finance/planned').send(rent(transfer)).expect(400);
    const { id } = await plan({ ...transfer, toAmount: 100 });
    await record(id, FIRST).expect(400);
    expect(await nextOn(id)).toBe(FIRST);
    const { body } = await record(id, FIRST, { toAmount: 90 }).expect(201);
    expect(body).toMatchObject({ toAccountId, amount: 5000, toAmount: 90 });
  });

  it('refuses what is not valid', async () => {
    const send = (change: Body) =>
      agent.post('/finance/planned').send(rent(change)).expect(400);
    await send({ title: ' ' });
    await send({ amount: 0 });
    await send({ accountId: randomUUID() });
    await send({ recurrence: { ...MONTHLY, until: '2026-12-25' } });
    await agent.get(`/finance/planned/${randomUUID()}`).expect(404);
    await record(randomUUID(), FIRST).expect(404);
  });

  it('records a retried request once', async () => {
    const id = randomUUID();
    const send = (change: Body = {}) =>
      agent
        .post('/finance/planned')
        .send(rent({ id, reminders: [-540], ...change }));
    await Promise.all([send().expect(201), send().expect(201)]);
    await send({ amount: 1 }).expect(409);
    await send({ reminders: [] }).expect(409);
  });

  it('keeps recorded transactions when it is deleted', async () => {
    const { id } = await plan();
    const { body } = await record(id, FIRST).expect(201);
    await agent.delete(`/finance/accounts/${accountId}`).expect(409);
    await agent.delete(`/finance/planned/${id}`).expect(204);
    await agent.delete(`/finance/planned/${id}`).expect(404);
    const path = `/finance/transactions/${(body as { id: string }).id}`;
    await agent.get(path).expect(200);
    await agent.delete(path).expect(204);
  });

  it('hides the plans of another user', async () => {
    const { id } = await plan();
    const db = drizzle(testDatabaseUrl);
    const userId = randomUUID();
    await db.insert(users).values({ id: userId });
    await db.$client.end();
    const other = await createTestApp(userId);
    try {
      const path = `/finance/planned/${id}`;
      const list = await other.agent.get('/finance/planned').expect(200);
      expect(list.body).toEqual([]);
      const due = await other.agent
        .get(`/finance/planned/due?from=${FIRST}&to=${THIRD}`)
        .expect(200);
      expect(due.body).toEqual([]);
      await other.agent.get(path).expect(404);
      await other.agent.put(path).send(rent()).expect(404);
      await other.agent.post(`${path}/skip`).send({ dueOn: FIRST }).expect(404);
      await other.agent.delete(path).expect(404);
    } finally {
      await other.app.close();
    }
  });

  it('reminds of a due date until it is settled', async () => {
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const { id } = await plan({
      startOn: day(0),
      recurrence: { ...MONTHLY, frequency: 'weekly' },
      reminders: [0],
    });
    const reminders = async () => {
      const { body } = await agent.get('/reminders?timeZone=UTC').expect(200);
      const { due, upcoming } = body as Record<
        'due' | 'upcoming',
        { source: Body; startOn: string }[]
      >;
      const own = (list: typeof due) =>
        list.filter(({ source }) => source.id === id);
      return { due: own(due), upcoming: own(upcoming) };
    };
    expect(await reminders()).toMatchObject({
      due: [{ startOn: day(0), source: { type: 'planned', title: 'Rent' } }],
      upcoming: [{ startOn: day(7) }],
    });
    await record(id, day(0)).expect(201);
    expect(await reminders()).toMatchObject({
      due: [],
      upcoming: [{ startOn: day(7) }],
    });
  });
});
