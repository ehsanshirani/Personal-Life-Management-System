import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { eq, getTableColumns } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  accounts,
  budgets,
  categories,
  events,
  notes,
  plannedTransactions,
  reminders,
  tasks,
  transactions,
  users,
} from '../src/db/schema.js';
import { exportedTables } from '../src/export/exported-tables.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

type Row = Record<string, unknown> & { id: string };
type TableName = keyof typeof exportedTables;
type File = { version: number; exportedAt: string } & Record<TableName, Row[]>;

const FILE_TYPE = 'application/octet-stream';
/** Persian text with a half-space, and a character outside the basic plane. */
const TEXT = '\u0645\u06cc\u200c\u062e\u0631\u0645 \u{1f600} "\\\n';

describe('Import (e2e)', () => {
  const db = drizzle(testDatabaseUrl);
  const ownerId = randomUUID();
  const strangerId = randomUUID();
  let app: INestApplication<App>;
  let agent: Agent;
  let stranger: { app: INestApplication<App>; agent: Agent };
  let file: File;

  const send = (content: string | Buffer, as = agent) =>
    as.post('/import').set('Content-Type', FILE_TYPE).send(content);
  const restore = (content: unknown, as = agent) =>
    send(JSON.stringify(content), as);
  const download = async (as = agent) =>
    (await as.get('/export/data.json').expect(200)).body as File;
  const isEmpty = async (as = agent) =>
    ((await as.get('/import').expect(200)).body as { isEmpty: boolean })
      .isEmpty;
  async function clear(owner: string) {
    for (const table of Object.values(exportedTables).reverse()) {
      await db.delete(table).where(eq(table.ownerId, owner));
    }
  }
  /** The file with a change in the first row of a table. */
  const changed = (table: TableName, change: object) => ({
    ...file,
    [table]: file[table].map((row, index) =>
      index === 0 ? { ...row, ...change } : row,
    ),
  });

  /** Each column of each table has a value of its own in some row. */
  async function seed(owner: string) {
    let second = 0;
    /** The export has the rows in the order of these times. */
    const created = () => ({
      ownerId: owner,
      createdAt: new Date(Date.UTC(2026, 0, 2, 3, 4, second++, 678)),
    });
    const updatedAt = new Date('2026-02-03T04:05:06.789Z');
    const rule = {
      frequency: 'monthly',
      interval: 2,
      calendar: 'jalali',
      until: '2027-12-29',
    } as const;
    const ids = () => ({ ...created(), updatedAt, id: randomUUID() });

    const [bank, card, food] = [ids(), ids(), ids()];
    await db.insert(accounts).values([
      {
        ...bank,
        name: TEXT,
        type: 'bank',
        currency: 'IRR',
        openingBalance: -10_000_000_000_000,
      },
      { ...card, name: 'Card', type: 'debt', currency: 'USD', archived: true },
    ]);
    await db
      .insert(categories)
      .values({ ...food, name: 'Food', kind: 'expense', archived: true });
    await db.insert(budgets).values([
      {
        ...ids(),
        categoryId: food.id,
        currency: 'IRR',
        startsOn: '2026-12-22',
        amount: 100_000,
      },
      { ...ids(), currency: 'EUR', startsOn: '2026-12-22' },
    ]);

    const [rent, saving] = [ids(), ids()];
    await db.insert(plannedTransactions).values([
      {
        ...rent,
        title: 'Rent',
        type: 'expense',
        accountId: bank.id,
        amount: 5000,
        categoryId: food.id,
        startOn: '2026-12-01',
        ...rule,
        settledThrough: '2026-12-01',
      },
      {
        ...saving,
        title: 'Saving',
        type: 'transfer',
        accountId: bank.id,
        amount: 9000,
        toAccountId: card.id,
        toAmount: 1050,
        startOn: '2027-01-01',
      },
    ]);
    await db.insert(transactions).values([
      {
        ...ids(),
        type: 'expense',
        accountId: bank.id,
        amount: 5100,
        categoryId: food.id,
        occurredOn: '2026-12-02',
        description: TEXT,
        plannedId: rent.id,
        plannedDueOn: '2026-12-01',
      },
      {
        ...ids(),
        type: 'transfer',
        accountId: bank.id,
        amount: 9000,
        toAccountId: card.id,
        toAmount: 1050,
        occurredOn: '2026-12-29',
      },
    ]);

    const [done, open, meeting] = [ids(), ids(), ids()];
    await db.insert(tasks).values([
      {
        ...done,
        title: 'Done',
        description: TEXT,
        status: 'done',
        priority: 'high',
        completedAt: new Date('2026-12-28T20:30:00.123Z'),
        tags: ['home', TEXT],
        checklist: [
          { text: TEXT, done: true },
          { text: 'Second', done: false },
        ],
      },
      {
        ...open,
        title: 'Open',
        startOn: '2026-12-20',
        dueOn: '2026-12-29',
        ...rule,
        ruleStartOn: '2026-11-29',
      },
    ]);
    await db.insert(events).values([
      {
        ...meeting,
        title: 'Meeting',
        description: TEXT,
        startOn: '2026-12-29',
        endOn: '2026-12-30',
        startTime: '23:30',
        endTime: '00:15',
        timeZone: 'Asia/Tehran',
        ...rule,
      },
      {
        ...ids(),
        title: 'All day',
        startOn: '2026-12-29',
        endOn: '2026-12-29',
      },
    ]);
    await db.insert(reminders).values([
      {
        ...created(),
        eventId: meeting.id,
        minutesBefore: 15,
        dismissedThrough: updatedAt,
      },
      { ...created(), taskId: open.id, minutesBefore: -540 },
      { ...created(), plannedId: rent.id, minutesBefore: 900 },
    ]);
    await db.insert(notes).values({
      ...ids(),
      title: 'Note',
      body: TEXT,
      tags: ['home'],
      pinned: true,
    });
  }

  beforeAll(async () => {
    await db.insert(users).values([{ id: ownerId }, { id: strangerId }]);
    ({ app, agent } = await createTestApp(ownerId));
    stranger = await createTestApp(strangerId);
    await seed(strangerId);
    file = await download(stranger.agent);
  });

  afterAll(async () => {
    await app.close();
    await stranger.app.close();
    await db.$client.end();
  });

  it('is tested with a value in every column', () => {
    const forgotten = Object.entries(exportedTables).flatMap(([name, table]) =>
      Object.entries(getTableColumns(table))
        .filter(
          ([column, { default: usual }]) =>
            column !== 'ownerId' &&
            !file[name as TableName].some(({ [column]: value }) =>
              Array.isArray(value)
                ? value.length > 0
                : value !== null && value !== usual,
            ),
        )
        .map(([column]) => `${name}.${column}`),
    );
    expect(forgotten).toEqual([]);
  });

  it('refuses data that belongs to another owner, and keeps both as they are', async () => {
    const { body } = await restore(file).expect(409);
    expect(body).toMatchObject({
      message: 'The data belongs to another account',
    });
    expect(await isEmpty()).toBe(true);
    expect({ ...(await download(stranger.agent)), exportedAt: '' }).toEqual({
      ...file,
      exportedAt: '',
    });
  });

  it('does not refer to a row of another owner', async () => {
    const { body } = await restore({
      version: 1,
      exportedAt: file.exportedAt,
      reminders: file.reminders.slice(0, 1),
    }).expect(400);
    expect(body).toMatchObject({
      message: 'reminders, row 1: eventId: is not in the file',
    });
  });

  describe('when the data is nowhere else', () => {
    beforeAll(() => clear(strangerId));
    afterEach(() => clear(ownerId));

    it('restores exactly what was exported', async () => {
      expect(await isEmpty()).toBe(true);
      await restore(file).expect(204);
      expect(await isEmpty()).toBe(false);

      const restored = await download();
      expect({ ...restored, exportedAt: file.exportedAt }).toEqual(file);
      expect(await isEmpty(stranger.agent)).toBe(true);
    });

    it('changes nothing when there is any data', async () => {
      await agent.post('/notes').send({ title: 'Mine' }).expect(201);
      await restore(file).expect(409);
      const { notes, tasks } = await download();
      expect(notes.map(({ title }) => title)).toEqual(['Mine']);
      expect(tasks).toEqual([]);
    });

    it('restores once when two requests come together', async () => {
      const answers = await Promise.all([restore(file), restore(file)]);
      const statuses = answers.map(({ status }) => status);
      expect(statuses.sort((a, b) => a - b)).toEqual([204, 409]);
      expect({ ...(await download()), exportedAt: file.exportedAt }).toEqual(
        file,
      );
    });

    it('reads an older file without the newer columns and tables', async () => {
      const older = {
        version: 1,
        exportedAt: file.exportedAt,
        tasks: file.tasks.map(
          ({
            tags: _tags,
            checklist: _checklist,
            frequency: _frequency,
            interval: _interval,
            calendar: _calendar,
            until: _until,
            ruleStartOn: _ruleStartOn,
            ...row
          }) => row,
        ),
      };
      await restore(older).expect(204);
      const restored = await download();
      expect(restored.notes).toEqual([]);
      expect(restored.tasks).toEqual(
        older.tasks.map((row) => ({
          ...row,
          tags: [],
          checklist: [],
          frequency: null,
          interval: null,
          calendar: null,
          until: null,
          ruleStartOn: null,
        })),
      );
    });

    it('takes a file of several megabytes', async () => {
      const [note] = file.notes;
      const many = Array.from({ length: 2500 }, () => ({
        ...note,
        id: randomUUID(),
        body: 'x'.repeat(1000),
      }));
      await restore({ ...file, notes: many }).expect(204);
      expect((await download()).notes).toHaveLength(2500);
    }, 20_000);

    it('names the table and the row that the database refuses', async () => {
      const [note] = file.notes;
      const many = Array.from({ length: 1500 }, (_, index) => ({
        ...note,
        id: randomUUID(),
        ...(index === 1234 && { title: '', body: '' }),
      }));
      const { body } = await restore({ ...file, notes: many }).expect(400);
      expect((body as Error).message).toMatch(
        /^notes, row 1235: .*notes_not_empty/,
      );
    });

    const missing = '00000000-0000-4000-8000-000000000099';
    it.each<[string, TableName, object]>([
      ['an unknown column', 'accounts', { ownerId: strangerId }],
      ['a missing id', 'accounts', { id: undefined }],
      ['a missing column', 'accounts', { name: undefined }],
      ['an id that is not one', 'accounts', { id: 'x' }],
      ['null in a required column', 'accounts', { openingBalance: null }],
      ['a number as text', 'accounts', { openingBalance: '1' }],
      ['a fraction', 'accounts', { openingBalance: 1.5 }],
      ['a very large amount', 'accounts', { openingBalance: 1e13 + 1 }],
      ['an unknown currency', 'accounts', { currency: 'GBP' }],
      ['text instead of yes or no', 'accounts', { archived: 'true' }],
      ['U+0000', 'accounts', { name: 'a\0b' }],
      ['half of a surrogate pair', 'accounts', { name: 'a\ud83d' }],
      [
        'text that cannot be indexed',
        'categories',
        {
          name: Array.from({ length: 300 }, () => randomUUID()).join(''),
        },
      ],
      ['a negative amount', 'budgets', { amount: -1 }],
      ['a missing category', 'budgets', { categoryId: missing }],
      ['a date that does not exist', 'budgets', { startsOn: '2026-02-29' }],
      ['a date before 1900', 'budgets', { startsOn: '0000-01-01' }],
      ['a time that is not one', 'budgets', { createdAt: 'yesterday' }],
      [
        'a time that no calendar can show',
        'budgets',
        { updatedAt: '9999-12-31T00:00:00.000Z' },
      ],
      ['a missing account', 'transactions', { accountId: missing }],
      ['a missing plan', 'transactions', { plannedId: missing }],
      [
        'half of a transfer',
        'transactions',
        { toAccountId: null, toAmount: 5 },
      ],
      ['half of a rule', 'plannedTransactions', { calendar: null }],
      ['a very long interval', 'plannedTransactions', { interval: 100 }],
      ['another checklist', 'tasks', { checklist: [{ text: 'a' }] }],
      ['no checklist', 'tasks', { checklist: 'a' }],
      [
        'U+0000 in a checklist',
        'tasks',
        { checklist: [{ text: '\0', done: true }] },
      ],
      ['null as a tag', 'tasks', { tags: [null] }],
      ['a done task without its time', 'tasks', { completedAt: null }],
      ['an unknown time zone', 'events', { timeZone: 'Mars/Base' }],
      ['25 hours', 'events', { startTime: '25:00:00' }],
      ['a reminder of nothing', 'reminders', { eventId: null }],
      ['a reminder far away', 'reminders', { minutesBefore: 1e9 }],
    ])('refuses %s', async (_name, table, change) => {
      const { body } = await restore(changed(table, change)).expect(400);
      expect((body as Error).message).toMatch(`${table}, row 1: `);
      expect(await isEmpty()).toBe(true);
    });

    it('refuses the same id or the same category twice', async () => {
      const [food] = file.categories;
      const { body } = await restore({
        ...file,
        categories: [food, food],
      }).expect(400);
      expect(body).toMatchObject({
        message: 'categories, row 2: id: is used twice',
      });
      const again = await restore({
        ...file,
        categories: [food, { ...food, id: randomUUID() }],
      }).expect(400);
      expect((again.body as Error).message).toMatch(/^categories, row 2: /);
      expect(await isEmpty()).toBe(true);
    });

    it.each<[string, (file: File) => unknown]>([
      ['another version', (file) => ({ ...file, version: 2 })],
      ['no version', (file) => ({ ...file, version: undefined })],
      ['no date', (file) => ({ ...file, exportedAt: undefined })],
      ['an unknown table', (file) => ({ ...file, users: [] })],
      ['a table that is no list', (file) => ({ ...file, notes: {} })],
      ['a row that is no object', (file) => ({ ...file, notes: [null] })],
      ['a list', (file) => [file]],
      ['null', () => null],
    ])('refuses a file with %s', async (_name, change) => {
      await restore(change(file)).expect(400);
      expect(await isEmpty()).toBe(true);
    });

    it.each<[string, string | Buffer]>([
      ['an empty file', ''],
      ['half of a file', '{"version":1,'],
      ['text that is not UTF-8', Buffer.from('7b2261223a22ff227d', 'hex')],
    ])('refuses %s', async (_name, content) => {
      await send(content).expect(400);
    });
  });

  describe('the size of the body', () => {
    const large = Buffer.alloc(2_000_000, ' ');

    it('is limited', async () => {
      const limit = 20 * 1024 * 1024;
      await send(Buffer.alloc(limit, ' ')).expect(400);
      await send(Buffer.alloc(limit + 1, ' ')).expect(413);
    });

    it('is not larger for other routes', async () => {
      await agent
        .post('/notes')
        .set('Content-Type', 'application/json')
        .send(large.toString())
        .expect(413);
      await agent
        .post('/notes')
        .set('Content-Type', FILE_TYPE)
        .send(large)
        .expect(400);
    });

    it('does not matter without a session', async () => {
      const visitor = request(app.getHttpServer());
      await visitor.get('/import').expect(401);
      await visitor
        .post('/import')
        .set('Content-Type', FILE_TYPE)
        // Otherwise the connection can close before the answer is read.
        .set('Connection', 'keep-alive')
        .send(large)
        .expect(401);
    });
  });

  it('asks for a file and not for a JSON body', async () => {
    await agent.post('/import').send({ version: 1 }).expect(415);
  });
});
