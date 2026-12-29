import { BadRequestException } from '@nestjs/common';
import { getTableColumns } from 'drizzle-orm';
import {
  getTableConfig,
  type PgColumn,
  type PgTable,
} from 'drizzle-orm/pg-core';
import { z } from 'zod';
import {
  calendarDate,
  recurrenceSchema,
} from '../calendar/recurrence.schema.js';
import { timeZone } from '../calendar/time-zone.schema.js';
import { MAX_AMOUNT } from '../finance/finance.schemas.js';
import { reminderMinutes } from '../reminders/reminder-rows.js';
import { exportedTables, FILE_VERSION } from './exported-tables.js';

type Row = Record<string, unknown> & { id: string };
export interface ImportedTable {
  name: string;
  table: PgTable;
  rows: Row[];
}

/** PostgreSQL stores neither U+0000 nor half of a surrogate pair. */
const text = z
  .string()
  // Looks for a bad character, because a pattern for the whole text overflows
  // the stack when the text is very long.
  .refine((value) => !/[\0\p{Surrogate}]/u.test(value), {
    message: 'has a character that is not allowed',
  });

/** An instant. The Jalali calendar cannot show the most distant years. */
const instant = z.iso
  .datetime()
  .refine((value) => value >= '1000' && value < '3000', {
    message: 'must be between 1000 and 2999',
  })
  .transform((value) => new Date(value));

/** Columns that take less than their type does. */
const ruleOfColumn: Record<string, z.ZodType> = {
  checklist: z.array(z.strictObject({ text, done: z.boolean() })),
  interval: recurrenceSchema.shape.interval.unwrap(),
  minutesBefore: reminderMinutes.in.element,
  timeZone,
};

function ruleOfType(name: string, column: PgColumn): z.ZodType {
  switch (column.columnType) {
    case 'PgUUID':
      return z.guid().toLowerCase();
    case 'PgText':
      return text;
    case 'PgArray':
      return z.array(text);
    case 'PgEnumColumn':
      return z.enum(column.enumValues!);
    case 'PgBoolean':
      return z.boolean();
    case 'PgBigInt53':
      return z.int().min(-MAX_AMOUNT).max(MAX_AMOUNT);
    case 'PgDateString':
      return calendarDate;
    case 'PgTime':
      return z.iso.time({ precision: 0 });
    case 'PgTimestamp':
      return instant;
    default:
      throw new Error(`The column "${name}" needs a rule for the import`);
  }
}

/** A column that is newer than the file is missing in it and gets its default. */
function ruleOf([name, column]: [string, PgColumn]) {
  const rule = ruleOfColumn[name] ?? ruleOfType(name, column);
  if (column.primary) return [name, rule];
  if (!column.notNull) return [name, rule.nullish()];
  return [name, column.hasDefault ? rule.optional() : rule];
}

const tables = Object.entries(exportedTables).map(([name, table]) => {
  const { ownerId, ...columns } = getTableColumns(table);
  const fields = Object.entries<PgColumn>(columns);
  return {
    name,
    table,
    row: z.strictObject(Object.fromEntries(fields.map(ruleOf))),
    /** The columns that hold the id of a row in another table. */
    references: getTableConfig(table)
      .foreignKeys.map((key) => key.reference())
      .flatMap(({ columns: from, foreignTable }) =>
        fields
          .filter(([, column]) => from.includes(column) && column !== ownerId)
          .map(([field]) => ({ field, foreignTable })),
      ),
  };
});

const fileSchema = z.strictObject({
  version: z.literal(FILE_VERSION),
  exportedAt: z.iso.datetime(),
  /** A table that is newer than the file is missing in it. */
  ...Object.fromEntries(
    tables.map(({ name }) => [name, z.array(z.unknown()).default([])]),
  ),
});

/**
 * Checks each row, and that it refers only to rows of the same file: the
 * database would also accept some references to rows of another owner. All
 * other rules between columns are checked by the database.
 */
export function parseFile(content: unknown): ImportedTable[] {
  const file = fileSchema.safeParse(content);
  if (!file.success) throw new BadRequestException(z.prettifyError(file.error));
  const data = file.data as Record<string, unknown>;

  const idsOf = new Map<PgTable, Set<unknown>>();
  return tables.map(({ name, table, row: schema, references }) => {
    const ids = new Set<unknown>();
    idsOf.set(table, ids);

    const rows = (data[name] as unknown[]).map((value, index) => {
      // Stops at the first problem: a large file could have very many.
      const row = schema.safeParse(value);
      if (!row.success) {
        const [{ path, message }] = row.error.issues;
        throw invalidRow(name, index, [...path, message].join(': '));
      }
      const { id } = row.data;
      if (ids.has(id)) throw invalidRow(name, index, 'id: is used twice');
      ids.add(id);
      for (const { field, foreignTable } of references) {
        const reference = row.data[field] ?? null;
        if (reference !== null && !idsOf.get(foreignTable)?.has(reference)) {
          throw invalidRow(name, index, `${field}: is not in the file`);
        }
      }
      return row.data as Row;
    });
    return { name, table, rows };
  });
}

/** Rows are counted from 1. */
export const invalidRow = (table: string, index: number, reason: string) =>
  new BadRequestException(`${table}, row ${index + 1}: ${reason}`);
