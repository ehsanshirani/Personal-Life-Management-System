import { formatDate, today } from "@plms/shared/calendar/jalali";
import { addDays } from "@plms/shared/calendar/calendar-system";
import messages from "@plms/shared/messages";
import type { Page } from "@playwright/test";
import {
  amount,
  button,
  createAccount,
  expect,
  inToman,
  open,
  row,
  submit,
  test,
} from "./fixtures";

const t = messages.capture;
/** The sentences between the quotation marks of the hint. */
const [spending, , project] = Array.from(
  t.hint.matchAll(/\u00ab([^\u00bb]+)\u00bb/g),
  ([, sentence]) => sentence,
);

const field = (page: Page) => page.getByLabel(t.label);
const form = (page: Page, name: string) =>
  page.getByRole("dialog", { name, exact: true });

async function countOf(page: Page, path: string): Promise<number> {
  const { items } = await (await page.request.get(`/api${path}`)).json();
  return items.length;
}

test("fills in an expense, which is stored only by the form", async ({
  page,
}) => {
  await createAccount(page, "Cash", 5_000_000);
  await open(page, "/");
  await field(page).fill(spending);
  await field(page).press("Enter");

  const dialog = form(page, messages.transactions.new);
  await expect(
    dialog.getByLabel(inToman(messages.transactions.amount)),
  ).toHaveValue("2000000");
  expect(await countOf(page, "/finance/transactions")).toBe(0);

  await button(dialog, messages.common.cancel).click();
  await expect(field(page)).toHaveValue(spending);
  await button(page, t.submit).click();
  await submit(dialog);
  await expect(field(page)).toHaveValue("");
  await expect(page.getByText(t.saved)).toBeVisible();
  await expect(amount(row(page, "Cash"), 3_000_000)).toBeVisible();
});

test("keeps the form open while Enter is held down", async ({ page }) => {
  await open(page, "/");
  await field(page).fill(project);
  await field(page).focus();
  for (let i = 0; i < 20; i++) {
    await page.keyboard.down("Enter");
  }
  await page.keyboard.up("Enter");
  const dialog = form(page, messages.tasks.new);
  await expect(dialog).toBeVisible();
  const path = `/tasks?view=open&today=${today()}`;
  expect(await countOf(page, path)).toBe(0);

  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  expect(await countOf(page, path)).toBe(1);
  await open(page, "/tasks?view=upcoming");
  await expect(
    page.getByText(formatDate(addDays(today(), 1))).first(),
  ).toBeVisible();
});

test("asks for an account before a transaction", async ({ page }) => {
  await open(page, "/");
  await field(page).fill(spending);
  await expect(
    page
      .locator("form")
      .getByRole("link", { name: messages.transactions.createAccount }),
  ).toBeVisible();
  await expect(button(page, t.submit)).toBeDisabled();
});
