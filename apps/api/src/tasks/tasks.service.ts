import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNull,
  lt,
  lte,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { tasks } from '../db/schema.js';
import { badRequestOnCheck } from '../shared/database-errors.js';
import type { CreateTask, ListTasks, UpdateTask } from './tasks.schemas.js';

const publicColumns = {
  id: tasks.id,
  title: tasks.title,
  description: tasks.description,
  status: tasks.status,
  priority: tasks.priority,
  startOn: tasks.startOn,
  dueOn: tasks.dueOn,
  completedAt: tasks.completedAt,
};

const DATES_REVERSED = 'startOn must not be after dueOn';

@Injectable()
export class TasksService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findAll(ownerId: string, query: ListTasks) {
    const where = and(
      eq(tasks.ownerId, ownerId),
      this.inView(query),
      query.dueFrom ? gte(tasks.dueOn, query.dueFrom) : undefined,
      query.dueTo ? lte(tasks.dueOn, query.dueTo) : undefined,
    );
    const [items, total] = await Promise.all([
      this.db
        .select(publicColumns)
        .from(tasks)
        .where(where)
        .orderBy(...this.orderOf(query.view), desc(tasks.id))
        .limit(query.limit)
        .offset(query.offset),
      this.db.$count(tasks, where),
    ]);
    return { items, total };
  }

  async findOne(ownerId: string, id: string) {
    const [task] = await this.db
      .select(publicColumns)
      .from(tasks)
      .where(this.ownedBy(ownerId, id));
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async create(ownerId: string, { id, ...input }: CreateTask) {
    const [created] = await badRequestOnCheck(
      this.db
        .insert(tasks)
        .values({
          ...input,
          id,
          ownerId,
          completedAt: input.status === 'done' ? sql`now()` : null,
        })
        .onConflictDoNothing({ target: tasks.id })
        .returning(publicColumns),
      DATES_REVERSED,
    );
    if (created) return created;

    // The id was used before: a retry of the same request returns the stored row.
    const [existing] = await this.db
      .select(publicColumns)
      .from(tasks)
      .where(this.ownedBy(ownerId, id!));
    const isRetry =
      existing !== undefined &&
      Object.entries(input).every(
        ([key, value]) => existing[key as keyof typeof input] === value,
      );
    if (!isRetry) throw new ConflictException('A different task has this id');
    return existing;
  }

  async update(ownerId: string, id: string, input: UpdateTask) {
    const [updated] = await badRequestOnCheck(
      this.db
        .update(tasks)
        .set({
          ...input,
          ...(input.status && {
            // Saving a finished task again keeps the time it was finished.
            completedAt:
              input.status === 'done'
                ? sql`coalesce(${tasks.completedAt}, now())`
                : null,
          }),
        })
        .where(this.ownedBy(ownerId, id))
        .returning(publicColumns),
      DATES_REVERSED,
    );
    if (!updated) throw new NotFoundException('Task not found');
    return updated;
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const removed = await this.db
      .delete(tasks)
      .where(this.ownedBy(ownerId, id))
      .returning({ id: tasks.id });
    if (removed.length === 0) throw new NotFoundException('Task not found');
  }

  private ownedBy(ownerId: string, id: string) {
    return and(eq(tasks.ownerId, ownerId), eq(tasks.id, id));
  }

  /**
   * Today, upcoming, and overdue never overlap. Tasks without any date are
   * only in the open view.
   */
  private inView({ view, today }: ListTasks): SQL | undefined {
    const open = inArray(tasks.status, ['todo', 'in_progress']);
    const notOverdue = or(isNull(tasks.dueOn), gte(tasks.dueOn, today));

    switch (view) {
      case 'open':
        return open;
      case 'overdue':
        return and(open, lt(tasks.dueOn, today));
      case 'today':
        return and(
          open,
          notOverdue,
          or(eq(tasks.dueOn, today), lte(tasks.startOn, today)),
        );
      case 'upcoming':
        return and(
          open,
          or(
            gt(tasks.startOn, today),
            and(isNull(tasks.startOn), gt(tasks.dueOn, today)),
          ),
        );
      case 'done':
      case 'canceled':
        return eq(tasks.status, view);
    }
  }

  private orderOf(view: ListTasks['view']): SQL[] {
    if (view === 'done') return [desc(tasks.completedAt)];
    if (view === 'canceled') return [desc(tasks.updatedAt)];
    return [
      // Undated tasks come last, which is where PostgreSQL sorts nulls.
      asc(sql`coalesce(${tasks.dueOn}, ${tasks.startOn})`),
      desc(tasks.priority),
      desc(tasks.createdAt),
    ];
  }
}
