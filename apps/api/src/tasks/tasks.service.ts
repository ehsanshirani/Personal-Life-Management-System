import { isDeepStrictEqual } from 'node:util';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  arrayContains,
  asc,
  count,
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
import { addDays, daysBetween } from '../calendar/dates.js';
import {
  recurrenceFromRow,
  recurrenceToColumns,
  type Recurrence,
} from '../calendar/recurrence.js';
import { tasks } from '../db/schema.js';
import { minutesOfTask, saveReminders } from '../reminders/reminder-rows.js';
import { badRequestOnCheck } from '../shared/database-errors.js';
import { nextDueOn } from './next-due.js';
import {
  isClosed,
  type CreateTask,
  type ListTasks,
  type UpdateTask,
} from './tasks.schemas.js';

type Database = Pick<NodePgDatabase, 'select' | 'insert' | 'update' | 'delete'>;

const columns = {
  id: tasks.id,
  title: tasks.title,
  description: tasks.description,
  status: tasks.status,
  priority: tasks.priority,
  startOn: tasks.startOn,
  dueOn: tasks.dueOn,
  completedAt: tasks.completedAt,
  reminders: minutesOfTask,
  tags: tasks.tags,
  checklist: tasks.checklist,
  frequency: tasks.frequency,
  interval: tasks.interval,
  calendar: tasks.calendar,
  until: tasks.until,
};

const INVALID_DATES =
  'startOn and dueOn must be in order, and a recurrence needs a dueOn that is not after until';

const IS_OPEN = inArray(tasks.status, ['todo', 'in_progress']);

@Injectable()
export class TasksService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findAll(ownerId: string, query: ListTasks) {
    const where = and(
      eq(tasks.ownerId, ownerId),
      this.inView(query),
      query.dueFrom ? gte(tasks.dueOn, query.dueFrom) : undefined,
      query.dueTo ? lte(tasks.dueOn, query.dueTo) : undefined,
      query.tag ? arrayContains(tasks.tags, [query.tag]) : undefined,
    );
    const [rows, total] = await Promise.all([
      this.db
        .select(columns)
        .from(tasks)
        .where(where)
        .orderBy(...this.orderOf(query.view), desc(tasks.id))
        .limit(query.limit)
        .offset(query.offset),
      this.db.$count(tasks, where),
    ]);
    return { items: rows.map(toTask), total };
  }

  /** The tags of open tasks. */
  findTags(ownerId: string) {
    const tag = sql<string>`unnest(${tasks.tags})`.as('tag');
    return this.db
      .select({ tag, count: count() })
      .from(tasks)
      .where(and(eq(tasks.ownerId, ownerId), IS_OPEN))
      .groupBy(tag)
      .orderBy(desc(count()), asc(tag));
  }

  async findOne(ownerId: string, id: string) {
    const task = await this.read(this.db, ownerId, id);
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  create(ownerId: string, { id, ...fields }: CreateTask) {
    const { reminders, recurrence, ...input } = fields;
    return this.db.transaction(async (tx) => {
      const [created] = await badRequestOnCheck(
        tx
          .insert(tasks)
          .values({
            ...input,
            ...ruleColumns(recurrence, input.dueOn),
            id,
            ownerId,
            completedAt: input.status === 'done' ? sql`now()` : null,
          })
          .onConflictDoNothing({ target: tasks.id })
          .returning({ id: tasks.id }),
        INVALID_DATES,
      );
      if (created) {
        await saveReminders(tx, { ownerId, taskId: created.id }, reminders);
        return this.read(tx, ownerId, created.id);
      }

      // The id was used before: a retry of the same request returns the stored task.
      const existing = await this.read(tx, ownerId, id!);
      const isRetry =
        existing !== undefined &&
        Object.entries(fields).every(([key, value]) =>
          isDeepStrictEqual(existing[key as keyof typeof fields], value),
        );
      if (!isRetry) throw new ConflictException('A different task has this id');
      return existing;
    });
  }

  update(ownerId: string, id: string, input: UpdateTask) {
    const { reminders, recurrence, today, ...fields } = input;
    return this.db.transaction(async (tx) => {
      // Two requests at the same time must not both create the next task.
      const [before] = await tx
        .select({
          status: tasks.status,
          dueOn: tasks.dueOn,
          frequency: tasks.frequency,
          interval: tasks.interval,
          calendar: tasks.calendar,
          until: tasks.until,
          ruleStartOn: tasks.ruleStartOn,
        })
        .from(tasks)
        .where(this.ownedBy(ownerId, id))
        .for('update');
      if (!before) throw new NotFoundException('Task not found');
      const rule = ruleAfter(before, recurrence, fields.dueOn);

      await badRequestOnCheck(
        tx
          .update(tasks)
          .set({
            ...fields,
            ...rule,
            // Set here too, because reminders alone change no column.
            updatedAt: new Date(),
            ...(fields.status && {
              // Saving a finished task again keeps the time it was finished.
              completedAt:
                fields.status === 'done'
                  ? sql`coalesce(${tasks.completedAt}, now())`
                  : null,
            }),
          })
          .where(this.ownedBy(ownerId, id)),
        INVALID_DATES,
      );
      if (reminders) {
        await saveReminders(tx, { ownerId, taskId: id }, reminders);
      }

      const task = (await this.read(tx, ownerId, id))!;
      if (!isClosed(task.status) || !task.recurrence) return task;

      // A closed task never keeps a rule. A retry that sends it again finds a
      // task that was closed before, and so creates nothing.
      await tx
        .update(tasks)
        .set(ruleColumns(null, null))
        .where(this.ownedBy(ownerId, id));
      if (!isClosed(before.status)) {
        // Without the date of the user, the date in UTC is at most a day off.
        const date = today ?? new Date().toISOString().slice(0, 10);
        await this.createNext(tx, ownerId, task, rule.ruleStartOn!, date);
      }
      return { ...task, recurrence: null };
    });
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const removed = await this.db
      .delete(tasks)
      .where(this.ownedBy(ownerId, id))
      .returning({ id: tasks.id });
    if (removed.length === 0) throw new NotFoundException('Task not found');
  }

  /** Adds the next task of a repeating one, unless the rule is over. */
  private async createNext(
    db: Database,
    ownerId: string,
    task: Task,
    ruleStartOn: string,
    today: string,
  ) {
    const dueOn = nextDueOn(
      { startOn: ruleStartOn, recurrence: task.recurrence },
      task.dueOn!,
      today,
    );
    if (!dueOn) return;

    const [next] = await db
      .insert(tasks)
      .values({
        ownerId,
        title: task.title,
        description: task.description,
        priority: task.priority,
        startOn:
          task.startOn &&
          addDays(task.startOn, daysBetween(task.dueOn!, dueOn)),
        dueOn,
        tags: task.tags,
        checklist: task.checklist.map(({ text }) => ({ text, done: false })),
        ...ruleColumns(task.recurrence, ruleStartOn),
      })
      .returning({ id: tasks.id });
    await saveReminders(db, { ownerId, taskId: next.id }, task.reminders);
  }

  private async read(db: Database, ownerId: string, id: string) {
    const [row] = await db
      .select(columns)
      .from(tasks)
      .where(this.ownedBy(ownerId, id));
    return row && toTask(row);
  }

  private ownedBy(ownerId: string, id: string) {
    return and(eq(tasks.ownerId, ownerId), eq(tasks.id, id));
  }

  /**
   * Today, upcoming, and overdue never overlap. Tasks without any date are
   * only in the open view.
   */
  private inView({ view, today }: ListTasks): SQL | undefined {
    const notOverdue = or(isNull(tasks.dueOn), gte(tasks.dueOn, today));

    switch (view) {
      case 'open':
        return IS_OPEN;
      case 'overdue':
        return and(IS_OPEN, lt(tasks.dueOn, today));
      case 'today':
        return and(
          IS_OPEN,
          notOverdue,
          or(eq(tasks.dueOn, today), lte(tasks.startOn, today)),
        );
      case 'upcoming':
        return and(
          IS_OPEN,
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

const ruleColumns = (
  recurrence: Recurrence | null,
  startOn: string | null,
) => ({
  ...recurrenceToColumns(recurrence),
  ruleStartOn: recurrence && startOn,
});

type Rule = Pick<
  typeof tasks.$inferSelect,
  'dueOn' | 'ruleStartOn' | keyof Recurrence
>;

/** A new due date or other steps start the rule again. A new last date does not. */
function ruleAfter(
  before: Rule,
  recurrence = recurrenceFromRow(before),
  dueOn = before.dueOn,
) {
  const isSame =
    dueOn === before.dueOn &&
    recurrence?.frequency === before.frequency &&
    recurrence.interval === before.interval &&
    recurrence.calendar === before.calendar;
  return ruleColumns(recurrence, isSame ? before.ruleStartOn : dueOn);
}

type TaskRow = Pick<
  typeof tasks.$inferSelect,
  Exclude<keyof typeof columns, 'reminders'>
> & { reminders: number[] };
type Task = ReturnType<typeof toTask>;

const toTask = ({
  frequency,
  interval,
  calendar,
  until,
  ...task
}: TaskRow) => ({
  ...task,
  recurrence: recurrenceFromRow({ frequency, interval, calendar, until }),
});
