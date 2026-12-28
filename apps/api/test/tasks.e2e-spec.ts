import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

interface Task {
  id: string;
  title: string;
  completedAt: string | null;
}

const TODAY = '2026-12-28';
const YESTERDAY = '2026-12-27';
const TOMORROW = '2026-12-29';

describe('Tasks (e2e)', () => {
  let app: INestApplication<App>;

  const post = (body: object) =>
    request(app.getHttpServer()).post('/tasks').send(body);
  const patch = (id: string, body: object) =>
    request(app.getHttpServer()).patch(`/tasks/${id}`).send(body);
  const create = async (body: object = {}) => {
    const response = await post({ title: randomUUID(), ...body }).expect(201);
    return response.body as Task;
  };
  const titles = async (view: string, today = TODAY) => {
    const { body } = await request(app.getHttpServer())
      .get(`/tasks?view=${view}&today=${today}&limit=200`)
      .expect(200);
    return (body as { items: Task[] }).items.map((task) => task.title);
  };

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
    const { body } = await request(app.getHttpServer())
      .get(`/tasks?today=${TODAY}&dueFrom=${day}&dueTo=${day}`)
      .expect(200);
    expect(body).toEqual({ items: [task], total: 1 });
  });

  it('deletes a task', async () => {
    const { id } = await create();
    const url = `/tasks/${id}`;
    await request(app.getHttpServer()).delete(url).expect(204);
    await request(app.getHttpServer()).get(url).expect(404);
    await request(app.getHttpServer()).delete(url).expect(404);
    await patch(id, { title: 'x' }).expect(404);
  });

  it.each([
    ['an empty title', { title: '  ' }],
    ['an unknown status', { title: 'x', status: 'later' }],
    ['an impossible date', { title: 'x', dueOn: '2026-02-30' }],
    ['an unknown field', { title: 'x', completedAt: TODAY }],
  ])('rejects %s', async (_name, body) => {
    await post(body).expect(400);
  });

  it('needs the date of the user', async () => {
    await request(app.getHttpServer()).get('/tasks').expect(400);
  });
});
