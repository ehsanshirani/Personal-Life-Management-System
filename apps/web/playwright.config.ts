import path from "node:path";
import { defineConfig, type PlaywrightTestConfig } from "@playwright/test";
import {
  API_PORT,
  API_URL,
  DATABASE_URL,
  OWNER,
  WEB_PORT,
  WEB_URL,
} from "./e2e/environment";

/** For a repeated run while only the tests change. */
const skipBuild = Boolean(process.env.E2E_SKIP_BUILD);
const build = skipBuild ? "" : "npm run build && ";

const server = {
  // Never test a server that something else has started.
  reuseExistingServer: false,
  timeout: 10 * 60_000,
  stderr: "pipe",
} satisfies Partial<PlaywrightTestConfig["webServer"]>;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  reporter: "list",
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  // A test that passes only the second time is a fault too.
  retries: 0,
  expect: { timeout: 10_000 },
  use: {
    baseURL: WEB_URL,
    locale: "fa-IR",
    timezoneId: "Asia/Tehran",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      testIgnore: "phone.spec.ts",
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: "phone",
      testMatch: ["phone.spec.ts", "pages.spec.ts"],
      use: {
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: [
    {
      ...server,
      command: `${build}node ../web/e2e/prepare-database.mjs && node dist/main.js`,
      cwd: path.join(__dirname, "../api"),
      url: `${API_URL}/health`,
      env: {
        HOST: "127.0.0.1",
        PORT: String(API_PORT),
        DATABASE_URL,
        COOKIE_SECURE: "false",
        TRUST_PROXY: "false",
        OWNER_EMAIL: OWNER.email,
        OWNER_PASSWORD: OWNER.password,
      },
    },
    {
      ...server,
      command: `${build}npx next start --hostname 127.0.0.1 --port ${WEB_PORT}`,
      url: `${WEB_URL}/login`,
      // The build stores the address of the API too.
      env: { API_URL },
    },
  ],
});
