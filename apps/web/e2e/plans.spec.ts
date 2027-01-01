import {
  daysInMonth,
  formatDate,
  fromIsoDate,
  shiftMonth,
  toIsoDate,
  today,
} from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import {
  amount,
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

test("records a repeating payment, and the next one waits", async ({
  page,
}) => {
  const t = messages.planned;
  await createAccount(page, "Savings", 1_000_000);
  const { day, ...month } = fromIsoDate(today());
  const next = shiftMonth(month, 1);
  // The 31st becomes the last day of a shorter month.
  const nextOn = toIsoDate({ ...next, day: Math.min(day, daysInMonth(next)) });

  await open(page, "/finance/planned");
  const dialog = await openDialog(page, t.new);
  await dialog.getByLabel(t.name).fill("Rent");
  await dialog.getByLabel(inToman(messages.transactions.amount)).fill("400000");
  await dialog
    .getByLabel(messages.events.repeat, { exact: true })
    .selectOption(messages.events.frequencies.monthly);
  await submit(dialog);
  const rent = row(page, "Rent");
  await expect(rent).toContainText(formatDate(today()));

  // What was really paid differs from the plan.
  const form = await openDialog(page, `${t.record}: Rent`, t.recordTitle);
  await form.getByLabel(inToman(messages.transactions.amount)).fill("410000");
  await submit(form, t.record);
  await expect(rent).toContainText(`${t.dueOn}: ${formatDate(nextOn)}`);
  await expect(rent).toHaveCount(1);

  await open(page, "/finance");
  await expect(amount(row(page, "Savings"), 590_000)).toBeVisible();
  await expect(amount(row(page, "Rent"), 410_000)).toBeVisible();
});

test("shows that a budget is exceeded", async ({ page }) => {
  const t = messages.budgets;
  const account = await createAccount(page, "Savings", 1_000_000);
  const category = await create(page, "/finance/categories", {
    name: "Food",
    kind: "expense",
  });
  const spend = (toman: number) =>
    create(page, "/finance/transactions", {
      type: "expense",
      accountId: account.id,
      categoryId: category.id,
      amount: rial(toman),
      occurredOn: today(),
    });
  await spend(60_000);

  await open(page, "/finance/budgets");
  const dialog = await openDialog(page, t.new);
  await dialog.getByLabel(t.target).selectOption("Food");
  await dialog.getByLabel(inToman(t.limit)).fill("100000");
  await submit(dialog);
  const food = row(page, "Food");
  await expect(food).toContainText(`${t.left} ${money(40_000)}`);

  await spend(90_000);
  await open(page, "/finance/budgets");
  await expect(food).toContainText(`${t.exceeded} ${money(50_000)}`);
  await expect(food.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
});

test("a payment makes a debt smaller", async ({ page }) => {
  const t = messages.debts;
  await createAccount(page, "Savings", 1_000_000);
  await open(page, "/finance/debts");

  const dialog = await openDialog(page, t.new);
  await dialog.getByLabel(t.name).fill("Sara");
  await dialog.getByLabel(inToman(t.amountOwed)).fill("500000");
  await submit(dialog);
  const sara = row(page, "Sara");
  await expect(sara).toContainText(t.directions.owedToUser);
  await expect(amount(sara, 500_000)).toBeVisible();

  const form = await openDialog(page, `${t.receive}: Sara`, t.receive);
  await form.getByLabel(inToman(t.amount)).fill("200000");
  await submit(form);
  await expect(amount(sara, 300_000)).toBeVisible();
  await expect(valueOf(page.getByRole("main"), t.owedToUser)).toContainText(
    money(300_000),
  );

  await open(page, "/finance/accounts");
  await expect(amount(row(page, "Savings"), 1_200_000)).toBeVisible();
});
