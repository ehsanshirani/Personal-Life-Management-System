import { BadRequestException } from '@nestjs/common';
import { parseFile } from './import.schemas.js';

const NOTE = {
  id: '00000000-0000-4000-8000-00000000000a',
  title: 'Note',
  createdAt: '2026-01-02T03:04:05.678Z',
};
const file = (tables: object) => ({
  version: 1,
  exportedAt: '2026-12-29T10:00:00.000Z',
  ...tables,
});
const parseNote = (change: object) =>
  parseFile(file({ notes: [{ ...NOTE, ...change }] })).find(
    ({ name }) => name === 'notes',
  )!.rows[0];

describe('parseFile', () => {
  it('reads a text as long as the largest file', () => {
    const body = '\u0645'.repeat(10_000_000);
    expect(parseNote({ body }).body === body).toBe(true);
    expect(() => parseNote({ body: `${body}\0` })).toThrow(BadRequestException);
    expect(() => parseNote({ body: `${body}\ud83d` })).toThrow(
      BadRequestException,
    );
  });

  it('takes no time that the calendar cannot show', () => {
    // A reminder can be before the first date that the forms take.
    for (const time of ['1899-12-02T00:00:00Z', '2200-01-01T00:00:00Z']) {
      expect(parseNote({ updatedAt: time }).updatedAt).toEqual(new Date(time));
    }
    for (const time of ['9999-12-31T00:00:00Z', '0001-01-01T00:00:00Z']) {
      expect(() => parseNote({ updatedAt: time }), time).toThrow(
        BadRequestException,
      );
    }
  });

  it.each(['__proto__', 'constructor', 'toString'])(
    'refuses the key %s',
    (key) => {
      const change = JSON.parse(`{"${key}":{"title":"x"}}`) as object;
      expect(() => parseNote(change)).toThrow(BadRequestException);
      expect(() =>
        parseFile(
          JSON.parse(
            `{"version":1,"exportedAt":"2026-12-29T10:00:00Z","${key}":[]}`,
          ),
        ),
      ).toThrow(BadRequestException);
    },
  );

  it('refuses rows that are nested very deeply', () => {
    const depth = 1_000_000;
    const value: unknown = JSON.parse('['.repeat(depth) + ']'.repeat(depth));
    expect(() => parseFile(value)).toThrow(BadRequestException);
    expect(() => parseFile(file({ notes: value }))).toThrow(
      BadRequestException,
    );
    expect(() => parseNote({ tags: value })).toThrow(BadRequestException);
  });
});
