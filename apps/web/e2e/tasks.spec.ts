import { addDays } from "@plms/shared/calendar/calendar-system";
import { formatDate, today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { formatProgress } from "@plms/shared/tasks/checklist";
import {
  button,
  create,
  expect,
  open,
  openDialog,
  row,
  submit,
  test,
} from "./fixtures";

const t = messages.tasks;

test("creates a task with a date, tags, and a checklist", async ({ page }) => {
  await open(page, "/tasks");
  const dialog = await openDialog(page, t.new);
  await dialog.getByLabel(t.name).fill("Plan the trip");
  await button(dialog, `${messages.calendar.setDate}: ${t.dueOn}`).click();
  await dialog.getByText(t.more, { exact: true }).click();
  await button(dialog, t.addStep).click();
  // Enter goes on to the next item.
  await page.keyboard.type("Tickets");
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("textbox", { name: t.step })).toHaveCount(2);
  await dialog.getByRole("textbox", { name: t.step }).last().fill("Hotel");
  await dialog.getByLabel(messages.notes.tags).fill("travel, family");
  await submit(dialog);

  const task = row(page, "Plan the trip");
  await expect(task).toContainText(`${t.dueOn}: ${formatDate(today())}`);
  await expect(
    task.getByRole("list", { name: messages.notes.tags }),
  ).toHaveText("travelfamily");

  await task.getByText(t.steps, { exact: true }).click();
  await task.getByRole("checkbox", { name: "Hotel" }).click();
  await expect(task.getByRole("checkbox", { name: "Hotel" })).toBeChecked();
  await expect(task).toContainText(
    formatProgress([
      { text: "Tickets", done: false },
      { text: "Hotel", done: true },
    ]),
  );

  // The tag finds the task, and hides the others.
  await create(page, "/tasks", { title: "Wash the car", tags: ["home"] });
  await open(page, "/tasks");
  await expect(row(page, "Wash the car")).toBeVisible();
  await page
    .getByLabel(messages.notes.tag, { exact: true })
    .selectOption("travel");
  await expect(row(page, "Wash the car")).toBeHidden();
  await expect(task).toBeVisible();
});

test("finishing a weekly task creates the next one once", async ({ page }) => {
  await open(page, "/tasks");
  const dialog = await openDialog(page, t.new);
  await dialog.getByLabel(t.name).fill("Water the plants");
  await button(dialog, `${messages.calendar.setDate}: ${t.dueOn}`).click();
  await dialog.getByText(t.more, { exact: true }).click();
  await dialog
    .getByLabel(messages.events.repeat, { exact: true })
    .selectOption(messages.events.frequencies.weekly);
  await submit(dialog);

  const task = row(page, "Water the plants");
  const done = task.getByRole("checkbox", {
    name: `${t.markDone} Water the plants`,
  });
  await expect(task).toContainText(formatDate(today()));
  await done.click();
  await expect(task).toContainText(formatDate(addDays(today(), 7)));
  await expect(task).toHaveCount(1);

  // To open the finished one again and to finish it adds nothing.
  await open(page, "/tasks?view=done");
  await expect(task).toHaveCount(1);
  await expect(done).toBeChecked();
  await done.click();
  await expect(page.getByText(t.empty.done)).toBeVisible();
  await open(page, "/tasks");
  await expect(task).toHaveCount(2);
  await done.first().click();
  await expect(task).toHaveCount(1);
  await expect(task).toContainText(formatDate(addDays(today(), 7)));
});

test("shows a due reminder until it is dismissed", async ({ page }) => {
  // One day before, at nine, so it is due at any time of this day.
  await create(page, "/tasks", {
    title: "Pay the bill",
    dueOn: today(),
    reminders: [15 * 60],
  });
  const count = page.getByText(messages.reminders.dueCount);
  await open(page, "/");
  await expect(count).toBeAttached();
  await expect(
    page
      .getByRole("region", { name: messages.dashboard.reminders })
      .getByRole("link", { name: "Pay the bill" }),
  ).toBeVisible();

  await open(page, "/reminders");
  const due = page.getByRole("region", {
    name: messages.reminders.due,
    exact: true,
  });
  await button(due, `${messages.reminders.dismiss}: Pay the bill`).click();
  await expect(due).toContainText(messages.reminders.emptyDue);
  await expect(count).not.toBeAttached();
});
