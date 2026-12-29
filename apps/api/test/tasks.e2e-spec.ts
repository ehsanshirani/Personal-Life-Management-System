import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { App } from 'supertest/types.js';
import { users } from '../src/db/schema.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

interface Task {
  id: string;
  title: string;
  status: string;
  startOn: string | null;
  dueOn: string | null;
  completedAt: string | null;
  reminders: number[];
  tags: string[];
  checklist: { text: string; done: boolean }[];
  recurrence: object | null;
}

const TODAY = '2026-12-28';
const YESTERDAY = '2026-12-27';
const TOMORROW = '2026-12-29';

describe('Tasks (e2e)', () => {
  let app: INestApplication<App>;
  let agent: Agent;

  const post = (body: object) => agent.post('/tasks').send(body);
  const patch = (id: string, body: object) =>
    agent.patch(`/tasks/${id}`).send(body);
  const create = async (body: object = {}) => {
    const response = await post({ title: randomUUID(), ...body }).expect(201);
    return response.body as Task;
  };
  const titles = async (view: string, today = TODAY) => {
    const { body } = await agent
      .get(`/tasks?view=${view}&today=${today}&limit=200`)
      .expect(200);
    return (body as { items: Task[] }).items.map((task) => task.title);
  };
  /** The open tasks with this title. */
  const openOnes = async ({ title }: Task) => {
    const { body } = await agent
      .get(`/tasks?today=${TODAY}&limit=200`)
      .expect(200);
    return (body as { items: Task[] }).items.filter(
      (task) => task.title === title,
    );
  };

  beforeAll(async () => {
    ({ app, agent } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('puts every open task with a date in exactly one dated view', async () => {
    const cases: [string, string | null, string | null, string | null][] = [
      ['due yesterday', null, YESTERDAY, 'overdue'],
      ['started, due yesterday', '2026-12-01', YESTERDAY, 'overdue'],
      ['due today', null, TODAY, 'today'],
      ['starts today', TODAY, null, 'today'],
      ['started, due tomorrow', YESTERDAY, TOMORROW, 'today'],
      ['due tomorrow', null, TOMORROW, 'upcoming'],
      ['starts tomorrow', TOMORROW, null, 'upcoming'],
      ['starts and is due tomorrow', TOMORROW, TOMORROW, 'upcoming'],
      ['has no date', null, null, null],
    ];
    for (const [title, startOn, dueOn] of cases) {
      await create({ title, startOn, dueOn });
    }

    const open = await titles('open');
    const views = {
      overdue: await titles('overdue'),
      today: await titles('today'),
      upcoming: await titles('upcoming'),
    };
    for (const [title, , , expected] of cases) {
      const found = Object.entries(views)
        .filter(([, items]) => items.includes(title))
        .map(([view]) => view);
      expect(found, title).toEqual(expected ? [expected] : []);
      expect(open).toContain(title);
    }
  });

  it('sorts by date, then priority, and puts undated tasks last', async () => {
    const dueOn = '1990-01-01';
    const undated = await create({ priority: 'high' });
    const low = await create({ dueOn, priority: 'low' });
    const high = await create({ dueOn, priority: 'high' });
    const later = await create({ dueOn: '1990-01-02', priority: 'high' });

    const order = await titles('open');
    const positions = [high, low, later, undated].map(({ title }) =>
      order.indexOf(title),
    );
    expect(positions).toEqual(positions.toSorted((a, b) => a - b));
  });

  it('records when a task was completed and clears it on reopening', async () => {
    const task = await create({ dueOn: YESTERDAY });
    expect(task.completedAt).toBeNull();

    const done = (await patch(task.id, { status: 'done' }).expect(200))
      .body as Task;
    expect(done.completedAt).not.toBeNull();
    expect(await titles('done')).toContain(task.title);
    expect(await titles('overdue')).not.toContain(task.title);

    const again = await patch(task.id, { status: 'done' }).expect(200);
    expect(again.body).toEqual(done);
    const renamed = await patch(task.id, { priority: 'high' }).expect(200);
    expect(renamed.body).toMatchObject({ completedAt: done.completedAt });

    const reopened = await patch(task.id, { status: 'todo' }).expect(200);
    expect(reopened.body).toMatchObject({ completedAt: null });
    expect(await titles('overdue')).toContain(task.title);
  });

  it('keeps canceled tasks out of the open views', async () => {
    const task = await create({ dueOn: TODAY, status: 'canceled' });
    expect(await titles('canceled')).toContain(task.title);
    expect(await titles('open')).not.toContain(task.title);
    expect(await titles('today')).not.toContain(task.title);
  });

  it('rejects dates in the wrong order, also against stored values', async () => {
    await post({ title: 'x', startOn: TOMORROW, dueOn: TODAY }).expect(400);
    const task = await create({ startOn: TODAY });
    await patch(task.id, { dueOn: YESTERDAY }).expect(400);
    await patch(task.id, { dueOn: YESTERDAY, startOn: null }).expect(200);
  });

  it('records a retried request once', async () => {
    const body = { id: randomUUID(), title: randomUUID() };
    await Promise.all([post(body).expect(201), post(body).expect(201)]);
    const open = await titles('open');
    expect(open.filter((title) => title === body.title)).toHaveLength(1);
    await post({ ...body, title: 'other' }).expect(409);
  });

  it('filters by due date', async () => {
    const day = '1991-05-05';
    const task = await create({ dueOn: day });
    await create({ dueOn: '1991-05-06' });
    await create({ startOn: day });
    const { body } = await agent
      .get(`/tasks?today=${TODAY}&dueFrom=${day}&dueTo=${day}`)
      .expect(200);
    expect(body).toEqual({ items: [task], total: 1 });
  });

  it('deletes a task', async () => {
    const { id } = await create();
    const url = `/tasks/${id}`;
    await agent.delete(url).expect(204);
    await agent.get(url).expect(404);
    await agent.delete(url).expect(404);
    await patch(id, { title: 'x' }).expect(404);
  });

  it.each([
    ['an empty title', { title: '  ' }],
    ['an unknown status', { title: 'x', status: 'later' }],
    ['an impossible date', { title: 'x', dueOn: '2026-02-30' }],
    ['an unknown field', { title: 'x', completedAt: TODAY }],
    ['a tag with a comma', { title: 'x', tags: ['a,b'] }],
    ['an empty step', { title: 'x', checklist: [{ text: ' ' }] }],
    [
      'too many steps',
      { title: 'x', checklist: Array(51).fill({ text: 'x' }) },
    ],
    [
      'a finished task that repeats',
      {
        title: 'x',
        dueOn: TODAY,
        status: 'done',
        recurrence: { frequency: 'daily', calendar: 'jalali' },
      },
    ],
  ])('rejects %s', async (_name, body) => {
    await post(body).expect(400);
  });

  it('has no tags, checklist, or rule unless they are given', async () => {
    expect(await create()).toMatchObject({
      tags: [],
      checklist: [],
      recurrence: null,
    });
  });

  it('stores tags and a checklist, and changes only what is sent', async () => {
    const task = await create({
      tags: [' home ', 'home', 'shop'],
      checklist: [{ text: ' milk ' }, { text: 'bread', done: true }],
    });
    expect(task).toMatchObject({
      tags: ['home', 'shop'],
      checklist: [
        { text: 'milk', done: false },
        { text: 'bread', done: true },
      ],
    });
    const checklist = [{ text: 'milk', done: true }];
    const changed = await patch(task.id, { checklist }).expect(200);
    expect(changed.body).toEqual({ ...task, checklist });
  });

  it('retries a task with every detail', async () => {
    const body = {
      id: randomUUID(),
      title: randomUUID(),
      dueOn: TODAY,
      tags: ['retry'],
      checklist: [{ text: 'step', done: false }],
      recurrence: { frequency: 'weekly', calendar: 'jalali' },
    };
    const first = await post(body).expect(201);
    expect((await post(body).expect(201)).body).toEqual(first.body);
    await post({ ...body, recurrence: null }).expect(409);
    await post({ ...body, checklist: [] }).expect(409);
  });

  it('filters by tag and counts the tags of open tasks', async () => {
    const [common, rare] = [`a-${randomUUID()}`, `b-${randomUUID()}`];
    const both = await create({ tags: [common, rare] });
    const one = await create({ tags: [common] });
    const done = await create({ tags: [rare], status: 'done' });

    const { body } = await agent.get('/tasks/tags').expect(200);
    const counts = (body as { tag: string }[]).filter(({ tag }) =>
      [common, rare].includes(tag),
    );
    expect(counts).toEqual([
      { tag: common, count: 2 },
      { tag: rare, count: 1 },
    ]);

    const tagged = async (tag: string, view: string) => {
      const { body } = await agent
        .get(`/tasks?today=${TODAY}&view=${view}&tag=${tag}`)
        .expect(200);
      const { items, total } = body as { items: Task[]; total: number };
      expect(total).toBe(items.length);
      return items.map(({ id }) => id).sort();
    };
    expect(await tagged(common, 'open')).toEqual([both.id, one.id].sort());
    expect(await tagged(rare, 'open')).toEqual([both.id]);
    expect(await tagged(rare, 'done')).toEqual([done.id]);
  });

  describe('repetition', () => {
    const recurrence = {
      frequency: 'weekly',
      interval: 1,
      calendar: 'jalali',
      until: null,
    };
    const finish = { status: 'done', today: TODAY };

    it('passes the rule on to the next task', async () => {
      const task = await create({
        description: 'text',
        priority: 'high',
        status: 'in_progress',
        startOn: YESTERDAY,
        dueOn: TODAY,
        reminders: [-540, 900],
        tags: ['weekly'],
        checklist: [
          { text: 'first', done: true },
          { text: 'second', done: false },
        ],
        recurrence,
      });
      const done = (await patch(task.id, finish).expect(200)).body as Task;
      expect(done).toEqual({
        ...task,
        status: 'done',
        completedAt: done.completedAt,
        recurrence: null,
      });

      const [next, ...others] = await openOnes(task);
      expect(others).toEqual([]);
      expect(next).toEqual({
        ...task,
        id: next.id,
        status: 'todo',
        startOn: '2027-01-03',
        dueOn: '2027-01-04',
        checklist: [
          { text: 'first', done: false },
          { text: 'second', done: false },
        ],
      });
    });

    it('creates one next task for requests at the same time and retries', async () => {
      const task = await create({ dueOn: TODAY, recurrence });
      const form = { ...finish, title: task.title, recurrence };
      await Promise.all(
        [finish, finish, form, form].map((body) =>
          patch(task.id, body).expect(200),
        ),
      );
      const retried = await patch(task.id, form).expect(200);
      expect(retried.body).toMatchObject({ recurrence: null });
      expect(await openOnes(task)).toHaveLength(1);
    });

    it('skips missed dates by the date of the user', async () => {
      const task = await create({ dueOn: '2026-12-07', recurrence });
      await patch(task.id, finish).expect(200);
      expect(await openOnes(task)).toMatchObject([{ dueOn: TODAY }]);
    });

    it('comes back to the day of the first date', async () => {
      const monthly = {
        ...recurrence,
        frequency: 'monthly',
        calendar: 'gregorian',
      };
      const task = await create({ dueOn: '2027-01-30', recurrence: monthly });
      await patch(task.id, finish).expect(200);
      const [february] = await openOnes(task);
      expect(february.dueOn).toBe('2027-02-28');

      // Saving the whole form, with another last date, is not a new start.
      await patch(february.id, {
        dueOn: february.dueOn,
        recurrence: { ...monthly, until: '2027-12-31' },
      }).expect(200);
      await patch(february.id, finish).expect(200);
      const [march] = await openOnes(task);
      expect(march.dueOn).toBe('2027-03-30');

      // A new due date is.
      await patch(march.id, { dueOn: '2027-03-31' }).expect(200);
      await patch(march.id, finish).expect(200);
      const [april] = await openOnes(task);
      expect(april.dueOn).toBe('2027-04-30');
      await patch(april.id, finish).expect(200);
      expect(await openOnes(task)).toMatchObject([{ dueOn: '2027-05-31' }]);
    });

    it('needs no date from an older client', async () => {
      const task = await create({ dueOn: '2199-01-01', recurrence });
      await patch(task.id, { status: 'done' }).expect(200);
      expect(await openOnes(task)).toMatchObject([{ dueOn: '2199-01-08' }]);
    });

    it('ends after the last date', async () => {
      const task = await create({
        dueOn: TODAY,
        recurrence: { ...recurrence, until: '2027-01-03' },
      });
      await patch(task.id, finish).expect(200);
      expect(await openOnes(task)).toEqual([]);
    });

    it('skips one task when it is canceled', async () => {
      const task = await create({ dueOn: TODAY, recurrence });
      const canceled = await patch(task.id, {
        status: 'canceled',
        today: TODAY,
      }).expect(200);
      expect(canceled.body).toMatchObject({ recurrence: null });
      expect(await openOnes(task)).toMatchObject([
        { dueOn: '2027-01-04', recurrence },
      ]);
    });

    it('stops when the rule is removed', async () => {
      const task = await create({ dueOn: TODAY, recurrence });
      await patch(task.id, { ...finish, recurrence: null }).expect(200);
      expect(await openOnes(task)).toEqual([]);
    });

    it('brings back no rule on reopening', async () => {
      const task = await create({ dueOn: TODAY, recurrence });
      await patch(task.id, finish).expect(200);
      const reopened = await patch(task.id, { status: 'todo' }).expect(200);
      expect(reopened.body).toMatchObject({ dueOn: TODAY, recurrence: null });
      await patch(task.id, finish).expect(200);
      expect(await openOnes(task)).toHaveLength(1);
    });

    it('uses what the same request changes', async () => {
      const task = await create({ dueOn: TODAY });
      await patch(task.id, {
        ...finish,
        dueOn: TOMORROW,
        reminders: [900],
        recurrence,
      }).expect(200);
      expect(await openOnes(task)).toMatchObject([
        { dueOn: '2027-01-05', reminders: [900], recurrence },
      ]);
    });

    it('needs a due date that is not after the last date', async () => {
      const until = { ...recurrence, until: TODAY };
      await post({ title: 'x', recurrence }).expect(400);
      await post({ title: 'x', dueOn: TOMORROW, recurrence: until }).expect(
        400,
      );
      const task = await create({ dueOn: TODAY, recurrence: until });
      await patch(task.id, { dueOn: null }).expect(400);
      await patch(task.id, { dueOn: TOMORROW }).expect(400);
      await patch(task.id, { dueOn: null, recurrence: null }).expect(200);
    });
  });

  it('keeps tasks private to their owner', async () => {
    const db = drizzle(testDatabaseUrl);
    const userId = randomUUID();
    await db.insert(users).values({ id: userId });
    await db.$client.end();
    const other = await createTestApp(userId);
    try {
      const task = await create({
        dueOn: TODAY,
        tags: ['private'],
        recurrence: { frequency: 'daily', calendar: 'jalali' },
      });
      const url = `/tasks/${task.id}`;
      await other.agent.get(url).expect(404);
      await other.agent.patch(url).send({ status: 'done' }).expect(404);
      await other.agent.delete(url).expect(404);
      const list = await other.agent.get(`/tasks?today=${TODAY}`).expect(200);
      expect(list.body).toEqual({ items: [], total: 0 });
      const tags = await other.agent.get('/tasks/tags').expect(200);
      expect(tags.body).toEqual([]);
      expect(await openOnes(task)).toEqual([task]);
    } finally {
      await other.app.close();
    }
  });

  it('does not take the date of the user as a change', async () => {
    const { id } = await create();
    await patch(id, { today: TODAY }).expect(400);
  });

  it('needs the date of the user', async () => {
    await agent.get('/tasks').expect(400);
  });
});
