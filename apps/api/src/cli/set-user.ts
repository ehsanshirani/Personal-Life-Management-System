import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { newCredentialsSchema } from '../auth/auth.schemas.js';
import { hashPassword } from '../auth/password.js';
import { envSchema } from '../config/env.js';
import { sessions, users } from '../db/schema.js';
import { LOCAL_OWNER_ID } from '../shared/owner.js';

/** Sets the email and password of the only user, and signs out every device. */
async function main(): Promise<void> {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const { DATABASE_URL } = envSchema.parse(process.env);

  const [email, password, repeated] = await ask([
    { text: 'Email: ' },
    { text: 'Password (at least 10 characters, not shown): ', hidden: true },
    { text: 'Password again: ', hidden: true },
  ]);
  if (password !== repeated) throw new Error('The passwords are different.');
  const result = newCredentialsSchema.safeParse({ email, password });
  if (!result.success) throw new Error(z.prettifyError(result.error));

  const passwordHash = await hashPassword(result.data.password);
  const db = drizzle(DATABASE_URL);
  try {
    await db.transaction(async (tx) => {
      await tx
        .insert(users)
        .values({ id: LOCAL_OWNER_ID, email: result.data.email, passwordHash })
        .onConflictDoUpdate({
          target: users.id,
          set: { email: result.data.email, passwordHash },
        });
      await tx.delete(sessions).where(eq(sessions.userId, LOCAL_OWNER_ID));
    });
  } finally {
    await db.$client.end();
  }
  console.log('Saved. Every device must sign in again.');
}

function ask(
  questions: { text: string; hidden?: boolean }[],
): Promise<string[]> {
  let muted = false;
  const output = new Writable({
    write(chunk: Buffer, _encoding, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    },
  });
  const lines = createInterface({
    input: process.stdin,
    output,
    terminal: process.stdin.isTTY,
  });
  const answers: string[] = [];

  return new Promise((resolve, reject) => {
    const showQuestion = () => {
      const { text, hidden = false } = questions[answers.length];
      muted = false;
      lines.setPrompt(text);
      lines.prompt();
      muted = hidden;
    };
    // Runs before the next character is read, so that a password that is
    // typed or pasted early stays hidden too.
    lines.on('line', (answer) => {
      if (muted) process.stdout.write('\n');
      answers.push(answer);
      if (answers.length < questions.length) showQuestion();
      else lines.close();
    });
    lines.on('close', () => {
      if (answers.length === questions.length) resolve(answers);
      else reject(new Error('\nCanceled.'));
    });
    showQuestion();
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
