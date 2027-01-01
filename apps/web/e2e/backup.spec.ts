import { today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import {
  amount,
  button,
  create,
  createAccount,
  expect,
  open,
  rial,
  row,
  test,
} from "./fixtures";

test("restores an exported file after everything was deleted", async ({
  page,
}, testInfo) => {
  const t = messages.settings;
  const account = await createAccount(page, "Savings", 1_000_000);
  const transaction = await create(page, "/finance/transactions", {
    type: "expense",
    accountId: account.id,
    amount: rial(250_000),
    occurredOn: today(),
  });
  const note = await create(page, "/notes", { title: "Recipes" });

  await open(page, "/settings");
  await expect(page.getByText(t.restore.notEmpty)).toBeVisible();
  const downloading = page.waitForEvent("download");
  await page.getByRole("link", { name: t.data.downloadAll }).click();
  const file = testInfo.outputPath("backup.json");
  await (await downloading).saveAs(file);

  for (const path of [
    `/finance/transactions/${transaction.id}`,
    `/finance/accounts/${account.id}`,
    `/notes/${note.id}`,
  ]) {
    expect((await page.request.delete(`/api${path}`)).ok()).toBe(true);
  }

  await open(page, "/settings");
  const choosing = page.waitForEvent("filechooser");
  await button(page, t.restore.choose).click();
  await (await choosing).setFiles(file);
  const dialog = page.getByRole("dialog", { name: t.restore.title });
  await button(dialog, t.restore.submit).click();
  await expect(page.getByText(t.restore.done)).toBeVisible();

  await open(page, "/finance");
  await expect(amount(row(page, "Savings"), 750_000)).toBeVisible();
  await open(page, "/notes");
  await expect(row(page, "Recipes")).toBeVisible();
});
