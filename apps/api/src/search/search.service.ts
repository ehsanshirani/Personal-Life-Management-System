import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  or,
  sql,
  type SQLChunk,
} from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { alias } from 'drizzle-orm/pg-core';
import { nextDate, recurrenceFromRow } from '../calendar/recurrence.js';
import {
  accounts,
  categories,
  events,
  notes,
  plannedTransactions,
  tasks,
  transactions,
} from '../db/schema.js';
import { joined, matchesSearch } from '../shared/text-search.js';
import { readAmounts } from './amounts.js';
import type { Search } from './search.schemas.js';

const toAccounts = alias(accounts, 'to_accounts');

/** Counted before the limit, so one query finds the rows and their number. */
const total = sql<number>`count(*) over ()`.mapWith(Number);

/** The length of the text that stands for a note without a title. */
const EXCERPT_LENGTH = 100;

@Injectable()
export class SearchService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async search(ownerId: string, query: Search) {
    try {
      const [
        foundTransactions,
        foundPlanned,
        foundTasks,
        foundEvents,
        foundNotes,
        foundAccounts,
        foundCategories,
      ] = await Promise.all([
        this.findTransactions(ownerId, query),
        this.findPlanned(ownerId, query),
        this.findTasks(ownerId, query),
        this.findEvents(ownerId, query),
        this.findNotes(ownerId, query),
        this.findAccounts(ownerId, query),
        this.findCategories(ownerId, query),
      ]);
      return {
        transactions: foundTransactions,
        planned: foundPlanned,
        tasks: foundTasks,
        events: foundEvents,
        notes: foundNotes,
        accounts: foundAccounts,
        categories: foundCategories,
      };
    } catch (error) {
      // Drizzle's own error quotes the searched text, which must not be logged.
      throw error instanceof Error ? (error.cause ?? error) : error;
    }
  }

  private async findTransactions(ownerId: string, { q, limit }: Search) {
    const rows = await this.db
      .select({
        id: transactions.id,
        type: transactions.type,
        description: transactions.description,
        occurredOn: transactions.occurredOn,
        amount: transactions.amount,
        currency: accounts.currency,
        accountId: transactions.accountId,
        accountName: accounts.name,
        toAmount: transactions.toAmount,
        toCurrency: toAccounts.currency,
        toAccountName: toAccounts.name,
        categoryId: transactions.categoryId,
        categoryName: categories.name,
        total,
      })
      .from(transactions)
      .innerJoin(accounts, eq(accounts.id, transactions.accountId))
      .leftJoin(toAccounts, eq(toAccounts.id, transactions.toAccountId))
      .leftJoin(categories, eq(categories.id, transactions.categoryId))
      .where(
        and(
          eq(transactions.ownerId, ownerId),
          or(
            matches(q, [
              transactions.description,
              categories.name,
              accounts.name,
              toAccounts.name,
            ]),
            ...readAmounts(q).flatMap(({ currency, amount }) => [
              and(
                eq(accounts.currency, currency),
                eq(transactions.amount, amount),
              ),
              and(
                eq(toAccounts.currency, currency),
                eq(transactions.toAmount, amount),
              ),
            ]),
          ),
        ),
      )
      .orderBy(
        desc(transactions.occurredOn),
        desc(transactions.createdAt),
        desc(transactions.id),
      )
      .limit(limit);
    return toPage(rows);
  }

  private async findPlanned(ownerId: string, { q, limit }: Search) {
    const rows = await this.db
      .select({
        id: plannedTransactions.id,
        title: plannedTransactions.title,
        type: plannedTransactions.type,
        amount: plannedTransactions.amount,
        currency: accounts.currency,
        startOn: plannedTransactions.startOn,
        frequency: plannedTransactions.frequency,
        interval: plannedTransactions.interval,
        calendar: plannedTransactions.calendar,
        until: plannedTransactions.until,
        settledThrough: plannedTransactions.settledThrough,
        total,
      })
      .from(plannedTransactions)
      .innerJoin(accounts, eq(accounts.id, plannedTransactions.accountId))
      .where(
        and(
          eq(plannedTransactions.ownerId, ownerId),
          matches(q, [plannedTransactions.title]),
        ),
      )
      .orderBy(desc(plannedTransactions.startOn), desc(plannedTransactions.id))
      .limit(limit);
    const { items, total: count } = toPage(rows);
    return {
      items: items.map((row) => ({
        id: row.id,
        title: row.title,
        type: row.type,
        amount: row.amount,
        currency: row.currency,
        /** The next open due date. Null when the plan is over. */
        nextOn: nextDate(
          { startOn: row.startOn, recurrence: recurrenceFromRow(row) },
          row.settledThrough,
        ),
      })),
      total: count,
    };
  }

  private async findTasks(ownerId: string, { q, limit }: Search) {
    const checklist = sql`(select string_agg(item ->> 'text', E'\n')
      from jsonb_array_elements(${tasks.checklist}) item)`;
    const rows = await this.db
      .select({
        id: tasks.id,
        title: tasks.title,
        status: tasks.status,
        dueOn: tasks.dueOn,
        total,
      })
      .from(tasks)
      .where(
        and(
          eq(tasks.ownerId, ownerId),
          matches(q, [
            tasks.title,
            tasks.description,
            joined(tasks.tags),
            checklist,
          ]),
        ),
      )
      // Open tasks first.
      .orderBy(
        desc(inArray(tasks.status, ['todo', 'in_progress'])),
        desc(tasks.updatedAt),
        desc(tasks.id),
      )
      .limit(limit);
    return toPage(rows);
  }

  private async findEvents(ownerId: string, { q, limit }: Search) {
    const rows = await this.db
      .select({
        id: events.id,
        title: events.title,
        startOn: events.startOn,
        frequency: events.frequency,
        interval: events.interval,
        calendar: events.calendar,
        until: events.until,
        total,
      })
      .from(events)
      .where(
        and(
          eq(events.ownerId, ownerId),
          matches(q, [events.title, events.description]),
        ),
      )
      .orderBy(desc(events.startOn), desc(events.id))
      .limit(limit);
    const { items, total: count } = toPage(rows);
    return {
      items: items.map((row) => ({
        id: row.id,
        title: row.title,
        startOn: row.startOn,
        recurrence: recurrenceFromRow(row),
      })),
      total: count,
    };
  }

  private async findNotes(ownerId: string, { q, limit }: Search) {
    const rows = await this.db
      .select({
        id: notes.id,
        /** The title, or the start of the body. */
        text: sql<string>`coalesce(nullif(${notes.title}, ''), left(${notes.body}, ${EXCERPT_LENGTH}))`,
        updatedAt: notes.updatedAt,
        total,
      })
      .from(notes)
      .where(
        and(
          eq(notes.ownerId, ownerId),
          matches(q, [notes.title, notes.body, joined(notes.tags)]),
        ),
      )
      .orderBy(desc(notes.updatedAt), desc(notes.id))
      .limit(limit);
    return toPage(rows);
  }

  private async findAccounts(ownerId: string, { q, limit }: Search) {
    const rows = await this.db
      .select({
        id: accounts.id,
        name: accounts.name,
        type: accounts.type,
        currency: accounts.currency,
        archived: accounts.archived,
        total,
      })
      .from(accounts)
      .where(and(eq(accounts.ownerId, ownerId), matches(q, [accounts.name])))
      .orderBy(asc(accounts.archived), asc(accounts.name), asc(accounts.id))
      .limit(limit);
    return toPage(rows);
  }

  private async findCategories(ownerId: string, { q, limit }: Search) {
    const rows = await this.db
      .select({
        id: categories.id,
        name: categories.name,
        kind: categories.kind,
        archived: categories.archived,
        total,
      })
      .from(categories)
      .where(
        and(eq(categories.ownerId, ownerId), matches(q, [categories.name])),
      )
      .orderBy(
        asc(categories.archived),
        asc(categories.name),
        asc(categories.id),
      )
      .limit(limit);
    return toPage(rows);
  }
}

/** A query of only half-spaces has no word, and finds nothing instead of all. */
const matches = (query: string, texts: SQLChunk[]) =>
  matchesSearch(query, texts) ?? sql`false`;

function toPage<Row extends { total: number }>(rows: Row[]) {
  return {
    items: rows.map(({ total: _total, ...item }) => item),
    total: rows[0]?.total ?? 0,
  };
}
