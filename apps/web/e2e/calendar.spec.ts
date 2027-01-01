import {
  formatDate,
  fromIsoDate,
  toIsoDate,
  today,
} from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { formatTime } from "@plms/shared/events/types";
import type { Page } from "@playwright/test";
import {
  button,
  expect,
  open,
  openDialog,
  row,
  submit,
  test,
} from "./fixtures";

const t = messages.events;

/** A day of the month that the calendar opens with. */
const dayOfMonth = (day: number) => toIsoDate({ ...fromIsoDate(today()), day });

/** The name goes on with the occasions and the number of items. */
const dayButton = (page: Page, date: string) =>
  page
    .getByRole("table")
    .getByRole("button", { name: new RegExp(`^${formatDate(date)}( |$)`) });

test("adds an event on a chosen day", async ({ page }) => {
  await open(page, "/calendar");
  await dayButton(page, dayOfMonth(10)).click();
  await expect(
    page.getByRole("heading", { name: formatDate(dayOfMonth(10)) }),
  ).toBeVisible();

  const dialog = await openDialog(page, t.new);
  await dialog.getByLabel(t.name).fill("Dentist");
  await dialog.getByLabel(t.allDay).uncheck();
  await dialog.getByLabel(t.startTime).fill("16:30");
  await dialog.getByLabel(t.endTime).fill("15:00");
  await button(dialog, messages.common.save).click();
  await expect(dialog.getByText(t.endBeforeStart)).toBeVisible();
  await dialog.getByLabel(t.endTime).fill("17:15");
  await submit(dialog);

  const time = formatTime({
    startOn: dayOfMonth(10),
    endOn: dayOfMonth(10),
    startTime: "16:30",
    endTime: "17:15",
  });
  await expect(row(page, "Dentist")).toContainText(time);
  await dayButton(page, dayOfMonth(11)).click();
  await expect(row(page, "Dentist")).toBeHidden();
});

test("shows a weekly event on each of its days", async ({ page }) => {
  await open(page, "/calendar");
  await dayButton(page, dayOfMonth(3)).click();
  const dialog = await openDialog(page, t.new);
  await dialog.getByLabel(t.name).fill("Football");
  await dialog
    .getByLabel(t.repeat, { exact: true })
    .selectOption(t.frequencies.weekly);
  await submit(dialog);

  await expect(row(page, "Football")).toBeVisible();
  for (const day of [10, 17, 24]) {
    await dayButton(page, dayOfMonth(day)).click();
    await expect(
      page.getByRole("heading", { name: formatDate(dayOfMonth(day)) }),
    ).toBeVisible();
    await expect(row(page, "Football")).toBeVisible();
  }
  await dayButton(page, dayOfMonth(11)).click();
  await expect(row(page, "Football")).toBeHidden();
});
