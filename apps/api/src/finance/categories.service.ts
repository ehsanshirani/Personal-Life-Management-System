import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { categories } from '../db/schema.js';
import {
  conflictOnDuplicate,
  conflictOnReference,
} from '../shared/database-errors.js';
import type { CreateCategory, UpdateCategory } from './finance.schemas.js';

const DUPLICATE = 'A category with this name and kind already exists';

const publicColumns = {
  id: categories.id,
  name: categories.name,
  kind: categories.kind,
  archived: categories.archived,
};

@Injectable()
export class CategoriesService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  findAll(ownerId: string) {
    return this.db
      .select(publicColumns)
      .from(categories)
      .where(eq(categories.ownerId, ownerId))
      .orderBy(asc(categories.kind), asc(categories.name));
  }

  async create(ownerId: string, input: CreateCategory) {
    const [category] = await conflictOnDuplicate(
      this.db
        .insert(categories)
        .values({ ...input, ownerId })
        .returning(publicColumns),
      DUPLICATE,
    );
    return category;
  }

  async update(ownerId: string, id: string, input: UpdateCategory) {
    const [category] = await conflictOnDuplicate(
      this.db
        .update(categories)
        .set(input)
        .where(and(eq(categories.ownerId, ownerId), eq(categories.id, id)))
        .returning(publicColumns),
      DUPLICATE,
    );
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const removed = await conflictOnReference(
      this.db
        .delete(categories)
        .where(and(eq(categories.ownerId, ownerId), eq(categories.id, id)))
        .returning({ id: categories.id }),
      'The category has recorded or planned transactions. Archive it instead.',
    );
    if (removed.length === 0) throw new NotFoundException('Category not found');
  }
}
