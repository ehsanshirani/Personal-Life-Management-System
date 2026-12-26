import { INestApplication } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { AppModule } from './../src/app.module.js';
import { users } from './../src/db/schema.js';

describe('Database (e2e)', () => {
  let app: INestApplication;
  let db: NodePgDatabase;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
    db = app.get(getDrizzleToken());
  });

  afterAll(async () => {
    await app.close();
  });

  it('stores and reads a user', async () => {
    const [created] = await db.insert(users).values({}).returning();
    const found = await db.select().from(users).where(eq(users.id, created.id));

    expect(found).toEqual([created]);
    expect(created.createdAt).toBeInstanceOf(Date);
  });

  it('rolls back a failed transaction', async () => {
    const before = await db.$count(users);

    await expect(
      db.transaction(async (tx) => {
        await tx.insert(users).values({});
        throw new Error('abort');
      }),
    ).rejects.toThrow('abort');

    expect(await db.$count(users)).toBe(before);
  });
});
