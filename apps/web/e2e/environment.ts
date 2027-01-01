/** Ports of their own, so that the development servers can keep running. */
export const API_PORT = 4310;
export const WEB_PORT = 3310;
export const API_URL = `http://127.0.0.1:${API_PORT}`;
export const WEB_URL = `http://127.0.0.1:${WEB_PORT}`;

/** Recreated by every run. */
export const DATABASE_URL =
  "postgresql://plms:plms_dev@localhost:5442/plms_browser_test";

/** Only for the sign-in test. The others get a user of their own. */
export const OWNER = {
  email: "owner@example.com",
  password: "browser-test-password",
};
