import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { expect, test } from "vitest";
import { config } from "./proxy";

const needsSession = (url: string) =>
  unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });

test.each(["/", "/settings", "/reminders", "/login/other", "/iconset"])(
  "asks for a session on %s",
  (url) => expect(needsSession(url)).toBe(true),
);

test.each([
  "/login",
  "/sw.js",
  "/manifest.webmanifest",
  "/favicon.ico",
  "/icon.svg",
  "/apple-icon.png",
  "/icons/icon-192.png",
  "/icons/badge-96.png",
  "/api/push/key",
])("leaves %s open", (url) => expect(needsSession(url)).toBe(false));
