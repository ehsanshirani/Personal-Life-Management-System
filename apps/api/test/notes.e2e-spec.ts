import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { App } from 'supertest/types.js';
import { users } from '../src/db/schema.js';
import { createTestApp, type Agent } from './test-app.js';
import { testDatabaseUrl } from './test-database.js';

interface Note {
  id: string;
  title: string;
  body: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

describe('Notes (e2e)', () => {
  let app: INestApplication<App>;
  let agent: Agent;
  let otherApp: INestApplication<App>;
  let other: Agent;

  const post = (body: object) => agent.post('/notes').send(body);
  const patch = (id: string, body: object) =>
    agent.patch(`/notes/${id}`).send(body);
  const create = async (body: object = {}) =>
    (await post({ title: randomUUID(), ...body }).expect(201)).body as Note;
  const list = async (query: object = {}, as = agent) =>
    (await as.get('/notes').query(query).expect(200)).body as {
      items: Note[];
      total: number;
    };
  const found = async (search: string) =>
    (await list({ search })).items.map(({ id }) => id);

  beforeAll(async () => {
    ({ app, agent } = await createTestApp());
    const otherId = randomUUID();
    const db = drizzle(testDatabaseUrl);
    await db.insert(users).values({ id: otherId });
    await db.$client.end();
    ({ app: otherApp, agent: other } = await createTestApp(otherId));
  });

  // Each test sees only its own notes.
  beforeEach(async () => {
    const { items } = await list({ limit: 200 });
    for (const { id } of items) await agent.delete(`/notes/${id}`).expect(204);
  });

  afterAll(async () => {
    await app.close();
    await otherApp.close();
  });

  it('stores a note and fills in what is missing', async () => {
    const note = await create({ title: '  Books  ' });
    expect(note).toEqual({
      id: note.id,
      title: 'Books',
      body: '',
      tags: [],
      pinned: false,
      createdAt: note.createdAt,
      updatedAt: note.createdAt,
    });
    expect((await agent.get(`/notes/${note.id}`).expect(200)).body).toEqual(
      note,
    );
  });

  it('trims tags and removes repeated ones', async () => {
    const { id, tags } = await create({ tags: [' b ', 'a', 'b'] });
    expect(tags).toEqual(['b', 'a']);
    const repeated = Array.from({ length: 21 }, () => 'a');
    const { body } = await patch(id, { tags: repeated }).expect(200);
    expect(body).toMatchObject({ tags: ['a'] });
  });

  it.each([
    ['no title and no body', {}],
    ['a blank title and body', { title: ' ', body: '\n' }],
    ['a long title', { title: 'x'.repeat(201) }],
    ['a long body', { body: 'x'.repeat(20_001) }],
    ['an empty tag', { title: 'x', tags: [' '] }],
    ['a long tag', { title: 'x', tags: ['x'.repeat(51)] }],
    ['a comma in a tag', { title: 'x', tags: ['a,b'] }],
    ['a Persian comma in a tag', { title: 'x', tags: ['a\u060cb'] }],
    [
      'too many tags',
      { title: 'x', tags: Array.from({ length: 21 }, (_, i) => `${i}`) },
    ],
    ['an unknown field', { title: 'x', color: 'red' }],
  ])('rejects %s', async (_name, body) => {
    await post(body).expect(400);
  });

  it('accepts a body of the greatest length', async () => {
    await create({ body: '\u06a9'.repeat(20_000) });
  });

  it('never leaves a note empty', async () => {
    const { id } = await create({ title: 'title' });
    await patch(id, { title: '' }).expect(400);
    await patch(id, { title: '', body: 'body' }).expect(200);
    await patch(id, { body: ' ' }).expect(400);
    await patch(id, {}).expect(400);
  });

  it('changes updatedAt with the content, but not with the pin', async () => {
    const note = await create({ body: 'body', tags: ['a'] });
    const pinned = await patch(note.id, { pinned: true }).expect(200);
    expect(pinned.body).toEqual({ ...note, pinned: true });

    // A form sends all fields, also when only the pin is different.
    const { title, body, tags } = note;
    const saved = await patch(note.id, { title, body, tags, pinned: false });
    expect(saved.body).toEqual(note);

    const changed = (await patch(note.id, { tags: [] }).expect(200))
      .body as Note;
    expect(Date.parse(changed.updatedAt)).toBeGreaterThan(
      Date.parse(note.updatedAt),
    );
    expect(changed).toEqual({
      ...note,
      tags: [],
      updatedAt: changed.updatedAt,
    });
  });

  it('lists pinned notes first, then the last changed ones', async () => {
    const first = await create();
    const second = await create();
    const third = await create();
    await patch(first.id, { pinned: true }).expect(200);
    await patch(second.id, { body: 'changed' }).expect(200);

    const order = [first.id, second.id, third.id];
    const { items, total } = await list();
    expect(items.map(({ id }) => id)).toEqual(order);
    expect(total).toBe(3);

    const page = await list({ limit: 1, offset: 1 });
    expect(page.items.map(({ id }) => id)).toEqual([second.id]);
    expect(page.total).toBe(3);
    await agent.get('/notes?limit=201').expect(400);
  });

  it('finds every word in the title, the body, or the tags', async () => {
    const { id } = await create({
      title: 'Garden plan',
      body: 'Buy SEEDS\nin spring',
      tags: ['home'],
    });
    await create({ title: 'Garden party' });

    expect(await found('garden')).toHaveLength(2);
    expect(await found(' spring  seed GARDEN Home ')).toEqual([id]);
    expect(await found('garden winter')).toEqual([]);
    // The end of one field and the start of the next are not one word.
    expect(await found('planbuy')).toEqual([]);
    expect(await found('')).toHaveLength(2);
  });

  it('takes the special characters of LIKE literally', async () => {
    const { id } = await create({ title: '100%_\\' });
    await create({ title: '100 percent' });
    for (const search of ['%', '_', '\\', '0%_\\']) {
      expect(await found(search), search).toEqual([id]);
    }
  });

  it('matches Arabic and Persian letters, and half-spaces and spaces', async () => {
    const forms = [
      '\u0645\u06cc\u200c\u06a9\u0646\u0645',
      '\u0645\u064a \u0643\u0646\u0645',
    ];
    const ids: string[] = [];
    for (const title of forms) ids.push((await create({ title })).id);
    for (const search of forms) {
      expect((await found(search)).toSorted()).toEqual(ids.toSorted());
    }
  });

  it('filters by a whole tag, also together with a search', async () => {
    const work = await create({ title: 'one', tags: ['work'] });
    const both = await create({ title: 'two', tags: ['home', 'work'] });
    await create({ title: 'two', tags: ['workshop'] });

    const { items, total } = await list({ tag: 'work' });
    expect(items.map(({ id }) => id)).toEqual([both.id, work.id]);
    expect(total).toBe(2);
    expect((await list({ tag: 'work', search: 'two' })).items).toEqual([both]);
    expect((await list({ tag: '', search: '' })).total).toBe(3);
  });

  it('counts the notes of each tag', async () => {
    expect((await agent.get('/notes/tags').expect(200)).body).toEqual([]);
    await create({ tags: ['b', 'c'] });
    await create({ tags: ['c', 'a'] });
    await create();
    expect((await agent.get('/notes/tags').expect(200)).body).toEqual([
      { name: 'c', count: 2 },
      { name: 'a', count: 1 },
      { name: 'b', count: 1 },
    ]);
  });

  it('records a retried request once', async () => {
    const body = { id: randomUUID(), title: 'once', tags: ['a', 'b'] };
    const [first, second] = await Promise.all([
      post(body).expect(201),
      post(body).expect(201),
    ]);
    expect(second.body).toEqual(first.body);
    expect((await list()).total).toBe(1);
    await post({ ...body, tags: ['b', 'a'] }).expect(409);
  });

  it('deletes a note', async () => {
    const { id } = await create();
    await agent.delete(`/notes/${id}`).expect(204);
    await agent.get(`/notes/${id}`).expect(404);
    await agent.delete(`/notes/${id}`).expect(404);
    await patch(id, { pinned: true }).expect(404);
  });

  it('keeps notes private to their owner', async () => {
    const note = await create({ tags: ['private'] });
    const url = `/notes/${note.id}`;
    await other.get(url).expect(404);
    await other.patch(url).send({ title: 'x' }).expect(404);
    await other.delete(url).expect(404);
    await other
      .post('/notes')
      .send({ id: note.id, title: note.title, tags: note.tags })
      .expect(409);
    expect(await list({}, other)).toEqual({ items: [], total: 0 });
    expect((await other.get('/notes/tags').expect(200)).body).toEqual([]);
    expect((await agent.get(url).expect(200)).body).toEqual(note);
  });

  it('refuses the character that the database cannot store', async () => {
    await agent.post('/notes').send({ title: 'a\u0000b' }).expect(400);
    await agent.get('/notes').query({ search: '\u0000' }).expect(400);
  });
});
