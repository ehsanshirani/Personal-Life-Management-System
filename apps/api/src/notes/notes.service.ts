import { isDeepStrictEqual } from 'node:util';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, arrayContains, asc, count, desc, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { notes } from '../db/schema.js';
import { badRequestOnCheck } from '../shared/database-errors.js';
import { joined, matchesSearch } from '../shared/text-search.js';
import type { CreateNote, ListNotes, UpdateNote } from './notes.schemas.js';

const publicColumns = {
  id: notes.id,
  title: notes.title,
  body: notes.body,
  tags: notes.tags,
  pinned: notes.pinned,
  createdAt: notes.createdAt,
  updatedAt: notes.updatedAt,
};

const EMPTY_NOTE = 'title or body must not be empty';

@Injectable()
export class NotesService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findAll(ownerId: string, { search, tag, limit, offset }: ListNotes) {
    const where = and(
      eq(notes.ownerId, ownerId),
      tag ? arrayContains(notes.tags, [tag]) : undefined,
      matchesSearch(search, [notes.title, notes.body, joined(notes.tags)]),
    );
    const [items, total] = await Promise.all([
      this.db
        .select(publicColumns)
        .from(notes)
        .where(where)
        .orderBy(desc(notes.pinned), desc(notes.updatedAt), desc(notes.id))
        .limit(limit)
        .offset(offset),
      this.db.$count(notes, where),
    ]);
    return { items, total };
  }

  findTags(ownerId: string) {
    const name = sql<string>`unnest(${notes.tags})`.as('name');
    return this.db
      .select({ name, count: count() })
      .from(notes)
      .where(eq(notes.ownerId, ownerId))
      .groupBy(name)
      .orderBy(desc(count()), asc(name));
  }

  async findOne(ownerId: string, id: string) {
    const note = await this.read(ownerId, id);
    if (!note) throw new NotFoundException('Note not found');
    return note;
  }

  async create(ownerId: string, { id, ...input }: CreateNote) {
    const [created] = await badRequestOnCheck(
      this.db
        .insert(notes)
        .values({ ...input, id, ownerId })
        .onConflictDoNothing({ target: notes.id })
        .returning(publicColumns),
      EMPTY_NOTE,
    );
    if (created) return created;

    // The id was used before: a retry of the same request returns the stored note.
    const existing = await this.read(ownerId, id!);
    const isRetry =
      existing !== undefined &&
      Object.entries(input).every(([key, value]) =>
        isDeepStrictEqual(existing[key as keyof typeof input], value),
      );
    if (!isRetry) throw new ConflictException('A different note has this id');
    return existing;
  }

  async update(ownerId: string, id: string, input: UpdateNote) {
    const sameContent = and(
      eq(notes.title, input.title ?? notes.title),
      eq(notes.body, input.body ?? notes.body),
      eq(notes.tags, input.tags ?? notes.tags),
    );
    const [updated] = await badRequestOnCheck(
      this.db
        .update(notes)
        .set({
          ...input,
          // Pinning a note does not make it a recently changed one.
          updatedAt: sql`case when ${sameContent} then ${notes.updatedAt} else now() end`,
        })
        .where(this.ownedBy(ownerId, id))
        .returning(publicColumns),
      EMPTY_NOTE,
    );
    if (!updated) throw new NotFoundException('Note not found');
    return updated;
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const removed = await this.db
      .delete(notes)
      .where(this.ownedBy(ownerId, id))
      .returning({ id: notes.id });
    if (removed.length === 0) throw new NotFoundException('Note not found');
  }

  private async read(ownerId: string, id: string) {
    const [note] = await this.db
      .select(publicColumns)
      .from(notes)
      .where(this.ownedBy(ownerId, id));
    return note;
  }

  private ownedBy(ownerId: string, id: string) {
    return and(eq(notes.ownerId, ownerId), eq(notes.id, id));
  }
}
