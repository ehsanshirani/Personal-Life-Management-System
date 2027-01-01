import messages from "@plms/shared/messages";
import { button, expect, open, test } from "./fixtures";

test("serves what a browser needs to install the app to visitors", async ({
  playwright,
  baseURL,
}) => {
  const visitor = await playwright.request.newContext({ baseURL });
  const get = (path: string) => visitor.get(path, { maxRedirects: 0 });

  const response = await get("/manifest.webmanifest");
  expect(response.status()).toBe(200);
  const manifest = await response.json();
  expect(manifest).toMatchObject({ dir: "rtl", display: "standalone" });
  for (const { src } of manifest.icons) {
    expect((await get(src)).status()).toBe(200);
  }

  const worker = await get("/sw.js");
  expect(worker.status()).toBe(200);
  expect(worker.headers()["content-type"]).toContain("javascript");
  expect(worker.headers()["cache-control"]).toContain("no-cache");
  await visitor.dispose();
});

test("shows a page of its own without a network", async ({ page, context }) => {
  await open(page, "/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) return;
    await new Promise((resolve) =>
      navigator.serviceWorker.addEventListener("controllerchange", resolve, {
        once: true,
      }),
    );
  });

  await context.setOffline(true);
  await page.goto("/tasks");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText(messages.app.offline.title);
  expect(await page.evaluate(() => caches.keys())).toEqual([]);

  await context.setOffline(false);
  await button(page, messages.common.retry).click();
  await expect(heading).toHaveText(messages.tasks.title);
});

test("says when notifications are not allowed", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Notification, "permission", { get: () => "denied" });
  });
  await open(page, "/settings");
  await expect(page.getByText(messages.push.states.denied)).toBeVisible();
});
