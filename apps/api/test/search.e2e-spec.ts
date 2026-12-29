import { randomUUID } from 'node:crypto';
import { INestApplication, Logger } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { App } from 'supertest/types.js';
import {
  accounts,
  categories,
  events,
  notes,
  plannedTransactions,
  tasks,
  transactions,
  users,
} from '../src/db/schema.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

type Kind =
  | 'transactions'
  | 'planned'
  | 'tasks'
  | 'events'
  | 'notes'
  | 'accounts'
  | 'categories';
type Results = Record<Kind, { items: { id: string }[]; total: number }>;

const NOTHING = { items: [], total: 0 };
const TABLES = [
  transactions,
  plannedTransactions,
  tasks,
  events,
  notes,
  accounts,
  categories,
];

describe('Search (e2e)', () => {
  const db = drizzle(testDatabaseUrl);
  const ownerId = randomUUID();
  const otherId = randomUUID();
  let app: INestApplication<App>;
  let agent: Agent;
  let otherApp: INestApplication<App>;
  let other: Agent;

  const search = async (q: string, query: object = {}, as = agent) =>
    (
      await as
        .get('/search')
        .query({ q, ...query })
        .expect(200)
    ).body as Results;
  /** The ids of one kind, in order. */
  const found = async (kind: Kind, q: string) =>
    (await search(q))[kind].items.map(({ id }) => id);

  const addAccount = async (
    values: Partial<typeof accounts.$inferInsert> = {},
  ) => {
    const [{ id }] = await db
      .insert(accounts)
      .values({
        ownerId,
        name: 'Wallet',
        type: 'cash',
        currency: 'IRR',
        ...values,
      })
      .returning({ id: accounts.id });
    return id;
  };
  const addCategory = async (name: string) => {
    const [{ id }] = await db
      .insert(categories)
      .values({ ownerId, name, kind: 'expense' })
      .returning({ id: categories.id });
    return id;
  };
  const addTransaction = async (
    accountId: string,
    values: Partial<typeof transactions.$inferInsert> = {},
  ) => {
    const [{ id }] = await db
      .insert(transactions)
      .values({
        ownerId,
        type: 'expense',
        accountId,
        amount: 10,
        occurredOn: '2026-05-01',
        ...values,
      })
      .returning({ id: transactions.id });
    return id;
  };
  const addTask = async (
    title: string,
    values: Partial<typeof tasks.$inferInsert> = {},
  ) => {
    const [{ id }] = await db
      .insert(tasks)
      .values({ ownerId, title, ...values })
      .returning({ id: tasks.id });
    return id;
  };

  beforeAll(async () => {
    await db.insert(users).values([{ id: ownerId }, { id: otherId }]);
    ({ app, agent } = await createTestApp(ownerId));
    ({ app: otherApp, agent: other } = await createTestApp(otherId));
  });

  beforeEach(async () => {
    for (const table of TABLES) {
      await db.delete(table).where(eq(table.ownerId, ownerId));
    }
  });

  afterAll(async () => {
    await app.close();
    await otherApp.close();
    await db.$client.end();
  });

  it('finds every kind, with what a result needs', async () => {
    const accountId = await addAccount({ name: 'Rent box' });
    const categoryId = await addCategory('Rent');
    const transactionId = await addTransaction(accountId, {
      categoryId,
      description: 'rent of May',
      amount: 50_000,
    });
    const [planned] = await db
      .insert(plannedTransactions)
      .values({
        ownerId,
        title: 'Next RENT',
        type: 'expense',
        accountId,
        amount: 60_000,
        startOn: '2026-05-01',
        frequency: 'monthly',
        interval: 1,
        calendar: 'gregorian',
        settledThrough: '2026-06-01',
      })
      .returning();
    const taskId = await addTask('Pay the rent', { dueOn: '2026-05-03' });
    const [event] = await db
      .insert(events)
      .values({
        ownerId,
        title: 'Meeting',
        description: 'About the rent',
        startOn: '2026-05-04',
        endOn: '2026-05-04',
        frequency: 'yearly',
        interval: 1,
        calendar: 'jalali',
      })
      .returning();
    const [note] = await db
      .insert(notes)
      .values({ ownerId, body: `rent ${'x'.repeat(200)}` })
      .returning();

    expect(await search('rent')).toEqual({
      transactions: {
        items: [
          {
            id: transactionId,
            type: 'expense',
            description: 'rent of May',
            occurredOn: '2026-05-01',
            amount: 50_000,
            currency: 'IRR',
            accountId,
            accountName: 'Rent box',
            toAmount: null,
            toCurrency: null,
            toAccountName: null,
            categoryId,
            categoryName: 'Rent',
          },
        ],
        total: 1,
      },
      planned: {
        items: [
          {
            id: planned.id,
            title: 'Next RENT',
            type: 'expense',
            amount: 60_000,
            currency: 'IRR',
            nextOn: '2026-07-01',
          },
        ],
        total: 1,
      },
      tasks: {
        items: [
          {
            id: taskId,
            title: 'Pay the rent',
            status: 'todo',
            dueOn: '2026-05-03',
          },
        ],
        total: 1,
      },
      events: {
        items: [
          {
            id: event.id,
            title: 'Meeting',
            startOn: '2026-05-04',
            recurrence: {
              frequency: 'yearly',
              interval: 1,
              calendar: 'jalali',
              until: null,
            },
          },
        ],
        total: 1,
      },
      notes: {
        items: [
          {
            id: note.id,
            text: `rent ${'x'.repeat(95)}`,
            updatedAt: note.updatedAt.toISOString(),
          },
        ],
        total: 1,
      },
      accounts: {
        items: [
          {
            id: accountId,
            name: 'Rent box',
            type: 'cash',
            currency: 'IRR',
            archived: false,
          },
        ],
        total: 1,
      },
      categories: {
        items: [
          { id: categoryId, name: 'Rent', kind: 'expense', archived: false },
        ],
        total: 1,
      },
    });
  });

  it('finds words of a transaction in its text, category, and accounts', async () => {
    const wallet = await addAccount({ name: 'Wallet' });
    const bank = await addAccount({ name: 'Savings' });
    const food = await addCategory('Food');
    const lunch = await addTransaction(wallet, {
      categoryId: food,
      description: 'Lunch',
    });
    const transfer = await addTransaction(wallet, {
      type: 'transfer',
      toAccountId: bank,
      toAmount: 10,
      occurredOn: '2026-05-02',
    });

    expect(await found('transactions', 'food wallet lunch')).toEqual([lunch]);
    expect(await found('transactions', 'savings')).toEqual([transfer]);
    // The newest one comes first.
    expect(await found('transactions', 'wallet')).toEqual([transfer, lunch]);
    expect(await found('transactions', 'food savings')).toEqual([]);
  });

  it('finds the exact amount as the user reads it', async () => {
    const toman = await addAccount();
    const dollar = await addAccount({ currency: 'USD' });
    const inToman = await addTransaction(toman, { amount: 20_000_000 });
    const inDollar = await addTransaction(dollar, { amount: 1250 });
    const exchange = await addTransaction(toman, {
      type: 'transfer',
      amount: 990_000,
      toAccountId: dollar,
      toAmount: 100_00,
    });
    // Ten times and a tenth of the first amount.
    await addTransaction(toman, { amount: 200_000_000 });
    await addTransaction(toman, { amount: 2_000_000 });

    for (const q of [
      '2,000,000',
      '2000000',
      '\u06f2\u066c\u06f0\u06f0\u06f0\u066c\u06f0\u06f0\u06f0',
    ]) {
      expect(await found('transactions', q), q).toEqual([inToman]);
    }
    expect(await found('transactions', '12.5')).toEqual([inDollar]);
    expect(await found('transactions', '100')).toEqual([exchange]);
    expect(await found('transactions', '99000')).toEqual([exchange]);
    // Far more than the database can store.
    expect(await found('transactions', '9'.repeat(100))).toEqual([]);
  });

  it('finds a task by its description, tags, and checklist, open ones first', async () => {
    const done = await addTask('Trip', {
      status: 'done',
      completedAt: new Date(),
    });
    const open = await addTask('Trip', {
      description: 'In spring',
      tags: ['family', 'fun'],
      checklist: [
        { text: 'Buy "tickets"', done: true },
        { text: 'Pack', done: false },
      ],
      // Changed before the finished one.
      updatedAt: new Date('2026-01-01'),
    });

    expect(await found('tasks', 'trip')).toEqual([open, done]);
    expect(await found('tasks', 'spring family "tickets" pack')).toEqual([
      open,
    ]);
    // Neither the names of fields nor two texts in a row are searched.
    expect(await found('tasks', 'true')).toEqual([]);
    expect(await found('tasks', 'familyfun')).toEqual([]);
  });

  it('matches the letters, digits, and half-spaces of both scripts', async () => {
    const forms = [
      '\u0645\u06cc\u200c\u06a9\u0646\u0645 \u06f1\u06f4',
      '\u0645\u064a \u0643\u0646\u0645 14',
      '\u0645\u06cc \u06a9\u0646\u0645 \u0661\u0664',
    ];
    const ids: string[] = [];
    for (const title of forms) ids.push(await addTask(title));
    for (const q of forms) {
      expect((await found('tasks', q)).toSorted(), q).toEqual(ids.toSorted());
    }
  });

  it('takes the special characters of LIKE literally', async () => {
    const id = await addTask('100%_\\');
    await addTask('100 percent');
    for (const q of ['%', '_', '\\', '0%_\\']) {
      expect(await found('tasks', q), q).toEqual([id]);
    }
  });

  it('limits the items of each kind, but counts them all', async () => {
    for (let index = 0; index < 7; index++) {
      await addTask(`Task ${index}`);
      await addCategory(`Task ${index}`);
    }
    const byDefault = await search('task');
    expect(byDefault.tasks.items).toHaveLength(5);
    expect(byDefault.tasks.total).toBe(7);
    expect(byDefault.categories.items).toHaveLength(5);

    const { tasks: limited } = await search('task', { limit: 2 });
    expect(limited.items).toHaveLength(2);
    expect(limited.total).toBe(7);
  });

  it('puts archived accounts and categories last', async () => {
    const archived = await addAccount({ name: 'Bank A', archived: true });
    const active = await addAccount({ name: 'Bank B' });
    expect(await found('accounts', 'bank')).toEqual([active, archived]);
  });

  it('finds nothing without a word', async () => {
    await addTask('One\u200ctwo');
    const results = await search('\u200c');
    expect(Object.values(results)).toEqual(Array(7).fill(NOTHING));
  });

  it.each([
    ['no query', {}],
    ['a blank query', { q: '  ' }],
    ['a long query', { q: 'x'.repeat(101) }],
    ['a limit of zero', { q: 'x', limit: 0 }],
    ['a large limit', { q: 'x', limit: 21 }],
    ['an unknown field', { q: 'x', kind: 'tasks' }],
  ])('rejects %s', async (_name, query) => {
    await agent.get('/search').query(query).expect(400);
  });

  it('keeps the data private to its owner', async () => {
    const account = await addAccount({ name: 'Secret' });
    await addTransaction(account, { description: 'Secret', amount: 70 });
    await addCategory('Secret');
    await addTask('Secret');
    await db.insert(notes).values({ ownerId, title: 'Secret' });

    for (const q of ['secret', '7']) {
      const results = await search(q, {}, other);
      expect(Object.values(results), q).toEqual(Array(7).fill(NOTHING));
    }
  });

  it('refuses the character that the database cannot store', async () => {
    await agent.get('/search').query({ q: 'a\u0000b' }).expect(400);
  });

  it('keeps the searched text out of the log when the database fails', async () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockReturnValue();
    const written = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    // A row that the query cannot read, and that no other test sees.
    await addTask('Broken', { checklist: {} as never });
    try {
      await agent.get('/search').query({ q: 'my-secret-word' }).expect(500);
      const output = JSON.stringify([
        ...log.mock.calls.flat().map(String),
        ...written.mock.calls.flat().map(String),
      ]);
      expect(output).not.toContain('my-secret-word');
      expect(output).toContain('cannot extract elements');
    } finally {
      log.mockRestore();
      written.mockRestore();
    }
  });
});
