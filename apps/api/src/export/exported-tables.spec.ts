import { getTableColumns, is } from 'drizzle-orm';
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import * as schema from '../db/schema.js';
import { exportedTables } from './exported-tables.js';

describe('exportedTables', () => {
  it('has every table with an owner, so that no data is forgotten', () => {
    const owned = Object.entries(schema)
      .filter(
        ([, table]) =>
          is(table, PgTable) &&
          Object.values(getTableColumns(table)).some(
            ({ name }) => name === 'owner_id',
          ),
      )
      .map(([name]) => name);
    expect(Object.keys(exportedTables).sort()).toEqual(owned.sort());
  });

  it('has a table after those that it refers to', () => {
    const tables: PgTable[] = Object.values(exportedTables);
    for (const [index, table] of tables.entries()) {
      const later = getTableConfig(table)
        .foreignKeys.map((key) => key.reference().foreignTable)
        .filter((foreign) => tables.indexOf(foreign) >= index);
      expect(later).toEqual([]);
    }
  });
});
