import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

interface Found {
  events: { id: string }[];
  occurrences: { eventId: string; startOn: string; startTime: string | null }[];
}

const DAY = '2026-12-28';
const base = { title: 'Event', startOn: DAY, endOn: DAY };
const time = { start: '09:00', end: '10:00', zone: 'Asia/Tehran' };
const monthly = { frequency: 'monthly', calendar: 'jalali' };

describe('Events (e2e)', () => {
  let app: INestApplication<App>;

  const http = () => request(app.getHttpServer());
  const create = async (body: object = {}) => {
    const response = await http()
      .post('/events')
      .send({ ...base, ...body })
      .expect(201);
    return response.body as { id: string };
  };
  const find = async (from: string, to: string, timeZone = 'Asia/Tehran') => {
    const { body } = await http()
      .get('/events')
      .query({ from, to, timeZone })
      .expect(200);
    return body as Found;
  };
  const startsOf = async (id: string, from: string, to: string) =>
    (await find(from, to)).occurrences
      .filter((item) => item.eventId === id)
      .map((item) => item.startOn);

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

  it('stores an event and reads it back unchanged', async () => {
    const body = {
      id: randomUUID(),
      title: 'Class',
      description: 'Room 2',
      startOn: DAY,
      endOn: DAY,
      time,
      recurrence: { ...monthly, interval: 2, until: '2027-12-28' },
      reminders: [0, 1440],
    };
    await http().post('/events').send(body).expect(201, body);
    await http().get(`/events/${body.id}`).expect(200, body);
  });

  it('finds occurrences of old recurring events until their last date', async () => {
    const { id } = await create({
      startOn: '2020-01-01',
      endOn: '2020-01-03',
      recurrence: {
        frequency: 'weekly',
        calendar: 'gregorian',
        until: '2026-01-07',
      },
    });
    expect(await startsOf(id, '2026-01-09', '2026-01-20')).toEqual([
      '2026-01-07',
    ]);
    expect(await startsOf(id, '2026-01-10', '2026-01-20')).toEqual([]);
  });

  it('returns only events that occur, sorted, with all-day ones first', async () => {
    const day = '1995-05-05';
    const at = { startOn: day, endOn: day };
    const late = await create({ ...at, time: { ...time, start: '09:30' } });
    const early = await create({ ...at, time });
    const allDay = await create(at);
    const other = await create({ startOn: '1995-05-06', endOn: '1995-05-06' });

    const found = await find(day, day);
    expect(found.occurrences.map((item) => item.eventId)).toEqual([
      allDay.id,
      early.id,
      late.id,
    ]);
    expect(found.events.map(({ id }) => id)).not.toContain(other.id);
  });

  it('finds a timed event on the day it has where the user is', async () => {
    const day = '1996-05-05';
    const { id } = await create({
      startOn: day,
      endOn: day,
      time: { start: '23:00', end: '23:30', zone: 'UTC' },
    });
    expect(await startsOf(id, '1996-05-06', '1996-05-06')).toEqual([
      '1996-05-06',
    ]);
    expect(await startsOf(id, day, day)).toEqual([]);
  });

  it('replaces the whole event', async () => {
    const { id } = await create({ time, recurrence: monthly });
    const body = { ...base, title: 'Changed' };
    const { body: saved } = await http()
      .put(`/events/${id}`)
      .send(body)
      .expect(200);
    expect(saved).toEqual({
      ...body,
      id,
      description: '',
      time: null,
      recurrence: null,
      reminders: [],
    });
    await http().put(`/events/${randomUUID()}`).send(body).expect(404);
  });

  it('records a retried request once', async () => {
    const body = { ...base, id: randomUUID(), time, recurrence: monthly };
    const send = (input: object) => http().post('/events').send(input);
    await Promise.all([send(body).expect(201), send(body).expect(201)]);
    expect(await startsOf(body.id, DAY, DAY)).toHaveLength(1);
    await send({ ...body, time: null }).expect(409);
  });

  it('deletes an event', async () => {
    const { id } = await create();
    await http().delete(`/events/${id}`).expect(204);
    await http().get(`/events/${id}`).expect(404);
    await http().delete(`/events/${id}`).expect(404);
  });

  it.each([
    ['an empty title', { title: ' ' }],
    ['an end before the start', { endOn: '2026-12-27' }],
    ['an end time before the start time', { time: { ...time, end: '08:00' } }],
    ['an unknown time zone', { time: { ...time, zone: 'Asia/Nowhere' } }],
    ['a time without a zone', { time: { start: '09:00', end: '10:00' } }],
    ['an unsupported year', { startOn: '0001-01-01' }],
    ['an event over a year long', { endOn: '2028-12-28' }],
    ['a reminder after a timed start', { time, reminders: [-1] }],
    ['a reminder over 30 days before', { reminders: [43_201] }],
    ['an interval of zero', { recurrence: { ...monthly, interval: 0 } }],
    [
      'a rule that ends before it starts',
      { recurrence: { ...monthly, until: '2026-12-27' } },
    ],
  ])('rejects %s', async (_name, body) => {
    await http()
      .post('/events')
      .send({ ...base, ...body })
      .expect(400);
  });

  it.each([
    ['no time zone', { from: DAY, to: DAY }],
    ['a reversed range', { from: DAY, to: '2026-12-27', timeZone: 'UTC' }],
    ['a very long range', { from: DAY, to: '2028-01-01', timeZone: 'UTC' }],
  ])('rejects a list with %s', async (_name, query) => {
    await http().get('/events').query(query).expect(400);
  });
});
