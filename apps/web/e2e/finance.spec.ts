import { today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import {
  amount,
  button,
  create,
  createAccount,
  expect,
  inToman,
  money,
  open,
  openDialog,
  rial,
  row,
  submit,
  test,
  valueOf,
} from "./fixtures";

const t = messages.transactions;
const { edit, delete: remove } = messages.common;

test("creates an account", async ({ page }) => {
  await open(page, "/finance/accounts");
  const dialog = await openDialog(page, messages.accounts.new);
  await dialog.getByLabel(messages.accounts.name).fill("Savings");
  await dialog
    .getByLabel(inToman(messages.accounts.openingBalance))
    .fill("1000000");
  await submit(dialog);

  await expect(amount(row(page, "Savings"), 1_000_000)).toBeVisible();
});

test("an expense changes the balance, the report, and the dashboard", async ({
  page,
}) => {
  await createAccount(page, "Savings", 1_000_000);
  await create(page, "/finance/categories", { name: "Food", kind: "expense" });
  await open(page, "/finance/transactions");

  const dialog = await openDialog(page, t.new);
  await dialog.getByLabel(inToman(t.amount)).fill("250000");
  await dialog.getByLabel(t.category).selectOption("Food");
  await dialog.getByLabel(t.description).fill("Lunch with friends");
  await submit(dialog);
  await expect(amount(row(page, "Lunch with friends"), 250_000)).toBeVisible();

  await open(page, "/finance");
  const summary = page.getByRole("region", { name: messages.overview.summary });
  await expect(valueOf(summary, messages.overview.expense)).toContainText(
    money(250_000),
  );
  await expect(amount(row(page, "Savings"), 750_000)).toBeVisible();

  await open(page, "/finance/reports");
  const report = page.getByRole("region", { name: messages.currency.IRR });
  await expect(valueOf(report, messages.reports.averageExpense)).toContainText(
    money(250_000),
  );

  await open(page, "/");
  const balances = page.getByRole("region", {
    name: messages.dashboard.balances,
  });
  await expect(amount(balances, 750_000)).toBeVisible();
  const month = page.getByRole("region", { name: messages.dashboard.month });
  await expect(valueOf(month, messages.overview.net)).toContainText(
    money(-250_000),
  );
});

test("edits and deletes an expense", async ({ page }) => {
  const account = await createAccount(page, "Savings", 1_000_000);
  await create(page, "/finance/transactions", {
    type: "expense",
    accountId: account.id,
    amount: rial(250_000),
    occurredOn: today(),
    description: "Lunch",
  });
  const title = `${t.types.expense}: ${t.uncategorized}`;
  const balances = page.getByRole("region", {
    name: messages.overview.balances,
  });
  await open(page, "/finance");
  await expect(amount(balances, 750_000)).toBeVisible();

  const form = await openDialog(page, `${edit} ${title}`, t.editTitle);
  await form.getByLabel(inToman(t.amount)).fill("300000");
  await submit(form);
  await expect(amount(row(page, "Lunch"), 300_000)).toBeVisible();
  await expect(amount(balances, 700_000)).toBeVisible();

  const question = await openDialog(page, `${remove} ${title}`, t.deleteTitle);
  await submit(question, remove);
  await expect(page.getByText(t.empty)).toBeVisible();
  await expect(amount(balances, 1_000_000)).toBeVisible();
});

test("a transfer moves money and is not an expense", async ({ page }) => {
  await createAccount(page, "Savings", 1_000_000);
  await createAccount(page, "Cash", 50_000);
  await open(page, "/finance");

  const dialog = await openDialog(page, t.new);
  // The radio itself is not visible, its label is the button.
  await dialog.getByText(t.types.transfer, { exact: true }).click();
  const option = (name: string) => `${name} (${messages.currency.IRR})`;
  await dialog.getByLabel(t.fromAccount).selectOption(option("Savings"));
  await dialog.getByLabel(t.toAccount).selectOption(option("Savings"));
  await dialog.getByLabel(inToman(t.amount)).fill("200000");
  await button(dialog, messages.common.save).click();
  await expect(dialog.getByText(messages.errors.sameAccount)).toBeVisible();

  await dialog.getByLabel(t.toAccount).selectOption(option("Cash"));
  await submit(dialog);
  const balances = page.getByRole("region", {
    name: messages.overview.balances,
  });
  await expect(amount(balances, 800_000)).toBeVisible();
  await expect(amount(balances, 250_000)).toBeVisible();
  await expect(page.getByText(messages.overview.emptySummary)).toBeVisible();
});
