import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

type Body = Record<string, unknown>;

describe('Finance (e2e)', () => {
  let app: INestApplication<App>;

  const post = (path: string, body: Body) =>
    request(app.getHttpServer()).post(`/finance/${path}`).send(body);
  const get = (path: string) =>
    request(app.getHttpServer()).get(`/finance/${path}`);
  const put = (path: string, body: Body) =>
    request(app.getHttpServer()).put(`/finance/${path}`).send(body);
  const patch = (path: string, body: Body) =>
    request(app.getHttpServer()).patch(`/finance/${path}`).send(body);
  const remove = (path: string) =>
    request(app.getHttpServer()).delete(`/finance/${path}`);

  const createdId = async (path: string, body: Body): Promise<string> => {
    const response = await post(path, body).expect(201);
    return (response.body as { id: string }).id;
  };
  const account = (overrides: Body = {}) =>
    createdId('accounts', {
      name: 'Main',
      type: 'bank',
      currency: 'IRR',
      ...overrides,
    });
  const category = (kind: string) =>
    createdId('categories', { name: randomUUID(), kind });
  const balance = async (id: string) => {
    const response = await get(`accounts/${id}`).expect(200);
    return (response.body as { balance: number }).balance;
  };
  const entry = (accountId: string, overrides: Body = {}) => ({
    type: 'expense',
    accountId,
    amount: 100,
    occurredOn: '2026-12-01',
    ...overrides,
  });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('derives the balance through create, edit and delete', async () => {
    const id = await account({ openingBalance: 1000 });
    expect(await balance(id)).toBe(1000);

    await post(
      'transactions',
      entry(id, { type: 'income', amount: 500 }),
    ).expect(201);
    const expense = await createdId('transactions', entry(id));
    expect(await balance(id)).toBe(1400);

    await put(`transactions/${expense}`, entry(id, { amount: 300 })).expect(
      200,
    );
    expect(await balance(id)).toBe(1200);

    await remove(`transactions/${expense}`).expect(204);
    await get(`transactions/${expense}`).expect(404);
    expect(await balance(id)).toBe(1500);
  });

  it('moves money in a transfer without counting income or expense', async () => {
    const from = await account({ openingBalance: 1000 });
    const to = await account({ type: 'cash' });
    const occurredOn = '2001-01-15';
    const transfer = {
      type: 'transfer',
      accountId: from,
      toAccountId: to,
      amount: 400,
      occurredOn,
    };
    await post('transactions', transfer).expect(201);
    await post('transactions', entry(from, { occurredOn })).expect(201);

    expect(await balance(from)).toBe(500);
    expect(await balance(to)).toBe(400);

    const { body } = await get('summary?from=2001-01-01&to=2001-01-31').expect(
      200,
    );
    expect(body).toMatchObject({
      currencies: [{ currency: 'IRR', income: 0, expense: 100, net: -100 }],
    });

    await post('transactions', { ...transfer, toAccountId: from }).expect(400);
  });

  it('needs both amounts for a transfer between currencies', async () => {
    const rial = await account({ openingBalance: 5_000_000 });
    const dollar = await account({ currency: 'USD' });
    const transfer = {
      type: 'transfer',
      accountId: rial,
      toAccountId: dollar,
      amount: 1_000_000,
      occurredOn: '2026-12-01',
    };

    await post('transactions', transfer).expect(400);
    await post('transactions', { ...transfer, toAmount: 150 }).expect(201);
    expect(await balance(rial)).toBe(4_000_000);
    expect(await balance(dollar)).toBe(150);
  });

  it('clears transfer fields when a transfer becomes an expense', async () => {
    const from = await account();
    const to = await account();
    const id = await createdId('transactions', {
      ...entry(from),
      type: 'transfer',
      toAccountId: to,
    });

    const { body } = await put(`transactions/${id}`, entry(from)).expect(200);
    expect(body).toMatchObject({ toAccountId: null, toAmount: null });
    expect(await balance(to)).toBe(0);
  });

  it('records a retried request once', async () => {
    const accountId = await account();
    const body = entry(accountId, { id: randomUUID() });

    await Promise.all([
      post('transactions', body).expect(201),
      post('transactions', body).expect(201),
    ]);
    expect(await balance(accountId)).toBe(-100);
    await post('transactions', { ...body, amount: 200 }).expect(409);
  });

  it('checks the category kind', async () => {
    const accountId = await account();
    const income = await category('income');
    const expense = await category('expense');

    await post('transactions', entry(accountId, { categoryId: income })).expect(
      400,
    );
    await post(
      'transactions',
      entry(accountId, { categoryId: randomUUID() }),
    ).expect(400);
    await post(
      'transactions',
      entry(accountId, { categoryId: expense }),
    ).expect(201);
  });

  it('protects accounts and categories that are in use', async () => {
    const accountId = await account();
    const categoryId = await category('expense');
    const id = await createdId(
      'transactions',
      entry(accountId, { categoryId }),
    );

    await remove(`accounts/${accountId}`).expect(409);
    await remove(`categories/${categoryId}`).expect(409);
    await patch(`accounts/${accountId}`, { archived: true }).expect(200);

    await remove(`transactions/${id}`).expect(204);
    await remove(`accounts/${accountId}`).expect(204);
    await remove(`categories/${categoryId}`).expect(204);
    await remove(`accounts/${accountId}`).expect(404);
  });

  it('rejects a duplicate category', async () => {
    const body = { name: randomUUID(), kind: 'expense' };
    await post('categories', body).expect(201);
    await post('categories', body).expect(409);
    await post('categories', { ...body, kind: 'income' }).expect(201);
  });

  it('filters and pages transactions', async () => {
    const accountId = await account();
    const other = await account();
    for (const occurredOn of ['2026-01-01', '2026-02-01', '2026-03-01']) {
      await post('transactions', entry(accountId, { occurredOn })).expect(201);
    }
    await post('transactions', {
      ...entry(other, { occurredOn: '2026-02-15' }),
      type: 'transfer',
      toAccountId: accountId,
    }).expect(201);

    const dates = async (query: string) => {
      const { body } = await get(
        `transactions?accountId=${accountId}${query}`,
      ).expect(200);
      const page = body as { total: number; items: { occurredOn: string }[] };
      return [page.total, ...page.items.map((item) => item.occurredOn)];
    };

    expect(await dates('')).toEqual([
      4,
      '2026-03-01',
      '2026-02-15',
      '2026-02-01',
      '2026-01-01',
    ]);
    expect(await dates('&type=transfer')).toEqual([1, '2026-02-15']);
    expect(await dates('&from=2026-02-01&to=2026-02-28&limit=1')).toEqual([
      2,
      '2026-02-15',
    ]);
  });

  it.each([
    ['a zero amount', { amount: 0 }],
    ['a fractional amount', { amount: 1.5 }],
    ['a text amount', { amount: '100' }],
    ['an impossible date', { occurredOn: '2026-02-30' }],
    ['an unknown field', { currency: 'USD' }],
  ])('rejects %s', async (_name, overrides) => {
    const accountId = await account();
    await post('transactions', entry(accountId, overrides)).expect(400);
  });

  it('rejects account updates that change the currency or nothing', async () => {
    const id = await account();
    await patch(`accounts/${id}`, { currency: 'USD' }).expect(400);
    await patch(`accounts/${id}`, {}).expect(400);
  });

  it('rejects a reversed date range', async () => {
    await get('summary?from=2026-02-01&to=2026-01-01').expect(400);
  });
});
