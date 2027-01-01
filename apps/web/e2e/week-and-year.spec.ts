import { formatDate, today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { create, expect, open, row, test } from "./fixtures";

const t = messages.calendar;

const timed = (title: string, start: string, end: string) => ({
  title,
  startOn: today(),
  endOn: today(),
  time: { start, end, zone: "Asia/Tehran" },
});

test("shows events at the same time side by side", async ({ page }) => {
  await create(page, "/events", timed("Dentist", "10:00", "11:30"));
  await create(page, "/events", timed("Call", "11:00", "12:00"));
  await create(page, "/events", timed("Lunch", "12:00", "13:00"));
  await open(page, "/calendar/week");

  const box = async (name: string) =>
    (await page.getByRole("button", { name: new RegExp(name) }).boundingBox())!;
  const [dentist, call, lunch] = await Promise.all([
    box("Dentist"),
    box("Call"),
    box("Lunch"),
  ]);
  expect(call.y).toBeGreaterThan(dentist.y);
  const overlaps =
    call.x < dentist.x + dentist.width && dentist.x < call.x + call.width;
  expect(overlaps).toBe(false);
  expect(lunch.width).toBeGreaterThan(dentist.width * 1.5);

  await page.getByRole("button", { name: /Dentist/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Dentist");
});

test("keeps the day when the view changes", async ({ page }) => {
  await create(page, "/events", timed("Dentist", "10:00", "11:30"));
  await open(page, "/calendar/year");
  const day = page.getByRole("link", {
    name: new RegExp(`^${formatDate(today())}.*${messages.agenda.kinds.event}`),
  });
  await day.click();
  await expect(row(page, "Dentist")).toBeVisible();
  await page.getByRole("link", { name: t.week, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.weekTitle);
  await expect(page.getByRole("button", { name: /Dentist/ })).toBeVisible();
});

test("says when a year is not supported", async ({ page }) => {
  await open(page, "/calendar/year?year=1700");
  await expect(page.getByText(t.unsupportedYear)).toBeVisible();
});
