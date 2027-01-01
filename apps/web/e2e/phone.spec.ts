import { formatDate, today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import {
  amount,
  createAccount,
  expect,
  inToman,
  open,
  openDialog,
  row,
  submit,
  test,
} from "./fixtures";

test("records an expense from the dashboard", async ({ page }) => {
  await createAccount(page, "Cash", 300_000);
  await open(page, "/");
  const dialog = await openDialog(page, messages.transactions.new);
  await dialog.getByLabel(inToman(messages.transactions.amount)).fill("45000");
  await submit(dialog);
  await expect(amount(row(page, "Cash"), 255_000)).toBeVisible();
});

test("adds an event to a day of the calendar", async ({ page }) => {
  await open(page, "/calendar");
  const day = page
    .getByRole("table")
    .getByRole("button", { name: new RegExp(`^${formatDate(today())}( |$)`) });
  await day.click();
  const dialog = await openDialog(page, messages.events.new);
  await dialog.getByLabel(messages.events.name).fill("Dentist");
  await submit(dialog);
  await expect(row(page, "Dentist")).toBeVisible();
  await expect(day).toHaveAccessibleName(
    new RegExp(messages.agenda.kinds.event),
  );
});
