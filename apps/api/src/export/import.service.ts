import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DatabaseError } from 'pg';
import { users } from '../db/schema.js';
import { exportedTables } from './exported-tables.js';
import { invalidRow, parseFile, type ImportedTable } from './import.schemas.js';

/** PostgreSQL takes at most 65,535 values in one statement. */
const ROWS_PER_INSERT = 1000;

@Injectable()
export class ImportService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async isEmpty(
    ownerId: string,
    db: Pick<NodePgDatabase, 'select'> = this.db,
  ): Promise<boolean> {
    for (const table of Object.values(exportedTables)) {
      const rows = await db
        .select({ id: table.id })
        .from(table)
        .where(eq(table.ownerId, ownerId))
        .limit(1);
      if (rows.length > 0) return false;
    }
    return true;
  }

  /** Adds everything or nothing, and only for an owner without any data. */
  async restore(ownerId: string, content: unknown): Promise<void> {
    const tables = parseFile(content);
    await this.db.transaction(async (tx) => {
      // Every new row refers to its owner and so waits for this lock. Nothing
      // can be added between the check and the end.
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, ownerId))
        .for('update');
      if (!(await this.isEmpty(ownerId, tx))) {
        throw new ConflictException('A restore needs an account without data');
      }
      for (const { rows, ...target } of tables) {
        const owned = rows.map((row) => ({ ...row, ownerId }));
        for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
          const part = owned.slice(start, start + ROWS_PER_INSERT);
          await insert(tx, target, part, start);
        }
      }
    });
  }
}

/** Halves the rows after an error, until the one that caused it is found. */
async function insert(
  db: Pick<NodePgDatabase, 'transaction'>,
  target: Omit<ImportedTable, 'rows'>,
  rows: object[],
  start: number,
): Promise<void> {
  try {
    // A savepoint, because an error ends the transaction around it.
    await db.transaction((tx) => tx.insert(target.table).values(rows));
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined;
    if (!(cause instanceof DatabaseError) || !isAboutValues(cause)) {
      // Drizzle's own error quotes all values, which must not be logged.
      throw cause ?? error;
    }
    // No id is twice in the file, and this owner had no rows.
    if (cause.constraint === `${cause.table}_pkey`) {
      throw new ConflictException('The data belongs to another account');
    }
    if (rows.length === 1) throw invalidRow(target.name, start, cause.message);
    const middle = Math.ceil(rows.length / 2);
    await insert(db, target, rows.slice(0, middle), start);
    await insert(db, target, rows.slice(middle), start + middle);
  }
}

/** Data exceptions, broken constraints, and values that are too long to index. */
const isAboutValues = ({ code }: DatabaseError) => /^(22|23|54)/.test(code!);
