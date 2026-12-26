import { pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

/** Owner of all personal data. Sign-in fields wait for the authentication decision. */
export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});
