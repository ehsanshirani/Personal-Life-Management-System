import {
  test as base,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";
import { formatAmount } from "@plms/shared/finance/money";
import messages from "@plms/shared/messages";
import { createSession } from "./create-session.mjs";
import { DATABASE_URL, WEB_URL } from "./environment";

export { expect };

/** Every test has its own user, so no test sees the data of another one. */
export const test = base.extend({
  storageState: async ({}, provide) => {
    const session = {
      name: "plms_session",
      value: await createSession(DATABASE_URL),
      domain: new URL(WEB_URL).hostname,
      path: "/",
      expires: -1,
      httpOnly: true,
      secure: false,
      sameSite: "Lax" as const,
    };
    await provide({ cookies: [session], origins: [] });
  },
});

/**
 * Opens a page for signed-in users. The number of due reminders is the first
 * thing that a page asks for when React is ready, so clicks work after it.
 */
export async function open(page: Page, path: string): Promise<void> {
  const ready = page.waitForResponse(/\/api\/reminders\?/);
  await page.goto(path);
  await ready;
}

/** Creates something through the API, as the user of the page. */
export async function create(
  page: Page,
  path: string,
  data: object,
): Promise<{ id: string }> {
  const response = await page.request.post(`/api${path}`, { data });
  expect(response.status(), await response.text()).toBe(201);
  return response.json();
}

export const createAccount = (page: Page, name: string, toman: number) =>
  create(page, "/finance/accounts", {
    name,
    type: "bank",
    currency: "IRR",
    openingBalance: rial(toman),
  });

export const rial = (toman: number) => toman * 10;

/** An amount in toman as the interface shows it. */
export const money = (toman: number) => formatAmount(rial(toman), "IRR");

/** The label of a field for an amount in toman. */
export const inToman = (label: string) => `${label} (${messages.currency.IRR})`;

export const button = (scope: Page | Locator, name: string) =>
  scope.getByRole("button", { name, exact: true });

/** The row or card of a list that has this text. */
export const row = (page: Page, text: string) =>
  page.getByRole("listitem").filter({ hasText: text });

/** An amount in this place, and not as a part of a longer one. */
export const amount = (scope: Locator, toman: number) =>
  scope.getByText(money(toman), { exact: true });

/** The value below a term of a description list. */
export const valueOf = (scope: Locator, term: string) =>
  scope
    .getByRole("term")
    .filter({ hasText: new RegExp(`^${term}$`) })
    .locator("+ dd");

/** Opens a dialog with a button of the page. */
export async function openDialog(
  page: Page,
  buttonName: string,
  title = buttonName,
): Promise<Locator> {
  await button(page, buttonName).click();
  const dialog = page.getByRole("dialog", { name: title, exact: true });
  await expect(dialog).toBeVisible();
  return dialog;
}

/** Sends the form of a dialog, which closes when the change is saved. */
export async function submit(
  dialog: Locator,
  name = messages.common.save,
): Promise<void> {
  await button(dialog, name).click();
  await expect(dialog).toBeHidden();
}
