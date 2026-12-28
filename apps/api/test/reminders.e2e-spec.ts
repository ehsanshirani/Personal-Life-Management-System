import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

interface Reminder {
  id: string;
  remindAt: string;
  minutesBefore: number;
  startOn: string;
  source: { type: string; id: string; title: string };
}
interface Found {
  due: Reminder[];
  upcoming: Reminder[];
}

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

/** Midnight at the start of the day, which has always passed today. */
const AT_START = 0;

describe('Reminders (e2e)', () => {
  let app: INestApplication<App>;

  const http = () => request(app.getHttpServer());
  const create = async (path: string, body: object) => {
    const response = await http().post(path).send(body).expect(201);
    return response.body as { id: string; reminders: number[] };
  };
  const createEvent = (body: object = {}) =>
    create('/events', {
      title: 'Event',
      startOn: day(0),
      endOn: day(0),
      reminders: [AT_START],
      ...body,
    });
  const createTask = (body: object = {}) =>
    create('/tasks', {
      title: 'Task',
      dueOn: day(0),
      reminders: [AT_START],
      ...body,
    });
  const of = async (sourceId: string) => {
    const { body } = await http().get('/reminders?timeZone=UTC').expect(200);
    const { due, upcoming } = body as Found;
    const mine = (item: Reminder) => item.source.id === sourceId;
    return { due: due.filter(mine), upcoming: upcoming.filter(mine) };
  };
  const dismiss = ({ id, remindAt }: Reminder) =>
    http().post(`/reminders/${id}/dismiss`).send({ through: remindAt });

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

  it('reminds of events and tasks, several times if asked', async () => {
    const event = await createEvent({
      startOn: day(3),
      endOn: day(3),
      reminders: [1440, AT_START, 1440],
    });
    expect(event.reminders).toEqual([0, 1440]);
    const { due, upcoming } = await of(event.id);
    expect(due).toEqual([]);
    expect(upcoming.map((item) => item.remindAt)).toEqual([
      `${day(2)}T00:00:00.000Z`,
      `${day(3)}T00:00:00.000Z`,
    ]);

    const task = await createTask();
    expect((await of(task.id)).due).toMatchObject([
      { source: { type: 'task', id: task.id, title: 'Task' }, startOn: day(0) },
    ]);
  });

  it('dismisses one time of a repeated event, not the next ones', async () => {
    const { id } = await createEvent({
      recurrence: { frequency: 'daily', calendar: 'jalali' },
    });
    const before = await of(id);
    expect(before.due).toHaveLength(1);
    expect(before.upcoming).toHaveLength(1);

    await dismiss(before.due[0]).expect(204);
    await dismiss(before.due[0]).expect(204);
    expect(await of(id)).toEqual({ due: [], upcoming: before.upcoming });
    await dismiss(before.upcoming[0]).expect(400);
  });

  it('stays dismissed when the event is edited', async () => {
    const event = await createEvent();
    await dismiss((await of(event.id)).due[0]).expect(204);
    const body = {
      title: 'Renamed',
      startOn: day(0),
      endOn: day(0),
      reminders: [AT_START, 1440],
    };
    await http().put(`/events/${event.id}`).send(body).expect(200);
    // Only the new reminder, for the day before, is due.
    expect((await of(event.id)).due).toMatchObject([{ minutesBefore: 1440 }]);
  });

  it('comes again when a task moves to a later date', async () => {
    const task = await createTask();
    await dismiss((await of(task.id)).due[0]).expect(204);
    await http()
      .patch(`/tasks/${task.id}`)
      .send({ dueOn: day(2) })
      .expect(200);
    expect(await of(task.id)).toMatchObject({
      due: [],
      upcoming: [{ remindAt: `${day(2)}T00:00:00.000Z` }],
    });
  });

  it('stops for completed tasks and comes back on reopening', async () => {
    const task = await createTask();
    const patch = (body: object) =>
      http().patch(`/tasks/${task.id}`).send(body).expect(200);
    await patch({ status: 'done' });
    expect((await of(task.id)).due).toEqual([]);
    await patch({ status: 'todo' });
    expect((await of(task.id)).due).toHaveLength(1);
    await patch({ dueOn: null });
    expect(await of(task.id)).toEqual({ due: [], upcoming: [] });
  });

  it('changes the reminders of a task only when they are sent', async () => {
    const task = await createTask();
    const patch = async (body: object) =>
      (await http().patch(`/tasks/${task.id}`).send(body).expect(200)).body as {
        reminders: number[];
      };
    expect((await patch({ title: 'Other' })).reminders).toEqual([0]);
    expect((await patch({ reminders: [] })).reminders).toEqual([]);
    expect((await of(task.id)).due).toEqual([]);
  });

  it('is deleted together with its source', async () => {
    const event = await createEvent();
    const [reminder] = (await of(event.id)).due;
    await http().delete(`/events/${event.id}`).expect(204);
    await dismiss(reminder).expect(404);
  });

  it('records a retried request once', async () => {
    const body = { id: randomUUID(), title: 'Retry', dueOn: day(0) };
    const send = (minutes: number[]) =>
      http()
        .post('/tasks')
        .send({ ...body, reminders: minutes });
    await Promise.all([send([0]).expect(201), send([0]).expect(201)]);
    expect((await of(body.id)).due).toHaveLength(1);
    await send([1440]).expect(409);
  });

  it('needs the time zone of the user', async () => {
    await http().get('/reminders').expect(400);
  });
});
