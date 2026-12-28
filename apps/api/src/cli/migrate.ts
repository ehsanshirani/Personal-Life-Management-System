import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { envSchema } from '../config/env.js';

/** Applies new migrations in production, where drizzle-kit is not installed. */
const { DATABASE_URL } = envSchema.parse(process.env);
const db = drizzle(DATABASE_URL);
try {
  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('The database is up to date.');
} finally {
  await db.$client.end();
}
