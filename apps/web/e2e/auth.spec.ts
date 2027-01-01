import messages from "@plms/shared/messages";
import { OWNER } from "./environment";
import { button, expect, open, test } from "./fixtures";

const t = messages.auth;

test.describe("without a session", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("sends a visitor to the sign-in page", async ({ page }) => {
    for (const path of ["/", "/finance/transactions", "/settings"]) {
      await page.goto(path);
      await expect(page).toHaveURL("/login");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);
    }
  });

  test("signs in with the right password only", async ({ page }) => {
    // Before React is ready, the button would send the plain form.
    await page.goto("/login", { waitUntil: "networkidle" });
    await button(page, t.signIn).click();
    await expect(page.getByText(messages.errors.required)).toHaveCount(2);

    await page.getByLabel(t.email).fill(OWNER.email);
    await page.getByLabel(t.password).fill("a wrong password");
    await button(page, t.signIn).click();
    await expect(page.getByText(t.wrong)).toBeVisible();
    await expect(page).toHaveURL("/login");

    await page.getByLabel(t.password).fill(OWNER.password);
    await button(page, t.signIn).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      messages.dashboard.title,
    );
  });
});

test("signs out and ends the session", async ({ page, context }) => {
  await open(page, "/tasks");
  const cookies = await context.cookies();

  await button(page, t.signOut).click();
  await expect(page).toHaveURL("/login");
  await page.goto("/tasks");
  await expect(page).toHaveURL("/login");

  // A copy of the old cookie does not open the app again.
  await context.addCookies(cookies);
  await page.goto("/tasks");
  await expect(page).toHaveURL("/login");
});
