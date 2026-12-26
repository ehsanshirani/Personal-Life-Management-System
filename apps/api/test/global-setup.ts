import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Client } from 'pg';
import { testDatabaseUrl } from './test-database.js';

/** Recreates the test database, so every run also applies all migrations from scratch. */
export default async function setup() {
  const adminUrl = new URL(testDatabaseUrl);
  const name = adminUrl.pathname.slice(1);
  if (!/^\w+_test$/.test(name)) {
    throw new Error(`Refusing to recreate "${name}": it must end in "_test"`);
  }
  adminUrl.pathname = '/postgres';

  const admin = new Client({ connectionString: adminUrl.href });
  await admin.connect();
  try {
    await admin.query(`drop database if exists "${name}" with (force)`);
    await admin.query(`create database "${name}"`);
  } finally {
    await admin.end();
  }

  const db = drizzle(testDatabaseUrl);
  try {
    await migrate(db, { migrationsFolder: './drizzle' });
  } finally {
    await db.$client.end();
  }
}
