import { execFileSync } from "node:child_process";
import pg from "pg";

/**
 * Recreates the database with all migrations and the owner. Runs in apps/api
 * after its build, and before the API starts.
 */
const url = new URL(process.env.DATABASE_URL);
const name = url.pathname.slice(1);
if (!/^\w+_test$/.test(name)) {
  throw new Error(`Refusing to recreate "${name}": it must end in "_test"`);
}
url.pathname = "/postgres";

const admin = new pg.Client({ connectionString: url.href });
await admin.connect();
try {
  await admin.query(`drop database if exists "${name}" with (force)`);
  await admin.query(`create database "${name}"`);
} finally {
  await admin.end();
}

const { OWNER_EMAIL, OWNER_PASSWORD } = process.env;
const run = (script, input) =>
  execFileSync(process.execPath, [`dist/cli/${script}.js`], {
    input,
    stdio: ["pipe", "ignore", "inherit"],
  });
run("migrate");
run("set-user", `${OWNER_EMAIL}\n${OWNER_PASSWORD}\n${OWNER_PASSWORD}\n`);
