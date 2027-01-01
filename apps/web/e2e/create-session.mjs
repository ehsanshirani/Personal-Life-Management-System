import { createHash, randomBytes } from "node:crypto";
import pg from "pg";

/**
 * Creates a user without any data and returns the token of a new session. This
 * goes straight to the database, because the app is made for one user and
 * limits how often one can sign in.
 *
 * Not TypeScript: the image of the web app is built without the types of pg.
 *
 * @param {string} databaseUrl
 * @returns {Promise<string>}
 */
export async function createSession(databaseUrl) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("base64url");
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query(
      `with new_user as (insert into users default values returning id)
       insert into sessions (token_hash, user_id, expires_at)
       select $1, id, now() + interval '1 day' from new_user`,
      [tokenHash],
    );
  } finally {
    await client.end();
  }
  return token;
}
