import type { Locator, Page } from "@playwright/test";
import { fromIsoDate, monthRange, today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import {
  button,
  create,
  createAccount,
  expect,
  open,
  rial,
  test,
} from "./fixtures";

const PAGES = [
  { path: "/", title: messages.dashboard.title },
  { path: "/finance", title: messages.overview.title },
  { path: "/finance/transactions", title: messages.transactions.title },
  { path: "/finance/planned", title: messages.planned.title },
  { path: "/finance/budgets", title: messages.budgets.title },
  { path: "/finance/reports", title: messages.reports.title },
  { path: "/finance/debts", title: messages.debts.title },
  { path: "/finance/accounts", title: messages.accounts.title },
  { path: "/finance/categories", title: messages.categories.title },
  { path: "/tasks", title: messages.tasks.title },
  { path: "/calendar", title: messages.calendar.title },
  { path: "/calendar/week", title: messages.calendar.weekTitle },
  { path: "/calendar/year", title: messages.calendar.yearTitle },
  { path: "/calendar/agenda", title: messages.agenda.title },
  { path: "/reminders", title: messages.reminders.title },
  { path: "/notes", title: messages.notes.title },
  { path: "/insights", title: messages.insights.title },
  { path: `/search?q=${"long".repeat(5)}`, title: messages.nav.search },
  { path: "/settings", title: messages.settings.title },
];

const FORMS = [
  { path: "/finance/transactions", name: messages.transactions.new },
  { path: "/finance/planned", name: messages.planned.new },
  { path: "/finance/budgets", name: messages.budgets.new },
  { path: "/finance/debts", name: messages.debts.new },
  { path: "/finance/accounts", name: messages.accounts.new },
  { path: "/finance/categories", name: messages.categories.new },
  { path: "/tasks", name: messages.tasks.new },
  { path: "/calendar", name: messages.events.new },
  { path: "/notes", name: messages.notes.new },
];

/** What takes the most room: long names without a space and large amounts. */
async function fillAccount(page: Page) {
  const name = "long".repeat(20);
  const account = await createAccount(page, name, 123_456_789_012);
  const category = await create(page, "/finance/categories", {
    name,
    kind: "expense",
  });
  const day = today();
  const expense = {
    type: "expense",
    accountId: account.id,
    categoryId: category.id,
    amount: rial(98_765_432_109),
  };
  const budget = await page.request.put("/api/finance/budgets", {
    data: {
      categoryId: category.id,
      currency: "IRR",
      amount: rial(1_000_000),
      startsOn: monthRange(fromIsoDate(day)).from,
    },
  });
  expect(budget.ok()).toBe(true);
  await Promise.all([
    create(page, "/finance/transactions", {
      ...expense,
      occurredOn: day,
      description: name,
    }),
    create(page, "/finance/planned", {
      ...expense,
      title: name,
      startOn: day,
    }),
    create(page, "/finance/accounts", {
      name,
      type: "debt",
      currency: "IRR",
      openingBalance: rial(-55_555_555_555),
    }),
    create(page, "/tasks", {
      title: name,
      dueOn: day,
      tags: ["long".repeat(12)],
      checklist: [{ text: name }],
      reminders: [15 * 60],
    }),
    create(page, "/events", { title: name, startOn: day, endOn: day }),
    create(page, "/notes", { title: name, body: name }),
  ]);
}

/** Lines of the accessibility tree with a control that has no name. */
async function unnamedControls(scope: Locator): Promise<string[]> {
  const control =
    /^\s*- (button|link|textbox|searchbox|combobox|checkbox|radio|progressbar)(?! ")\b/;
  const tree = await scope.ariaSnapshot();
  return tree.split("\n").filter((line) => control.test(line));
}

const overflow = (page: Page) =>
  page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });

for (const { path, title } of PAGES) {
  test(`${path.split("?")[0]} opens without faults`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await fillAccount(page);

    await open(page, path);
    await expect(page.getByText(messages.common.loading)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText([title]);
    expect(await unnamedControls(page.locator("body"))).toEqual([]);
    expect(await overflow(page)).toBe(0);
    expect(errors).toEqual([]);
  });
}

test("every form has named fields and fits", async ({ page }) => {
  await fillAccount(page);
  for (const { path, name } of FORMS) {
    await test.step(path, async () => {
      await open(page, path);
      await button(page, name).click();
      const dialog = page.getByRole("dialog", { name, exact: true });
      await expect(dialog).toBeVisible();
      expect(await unnamedControls(dialog)).toEqual([]);
      const extra = await dialog.evaluate(
        (element) => element.scrollWidth - element.clientWidth,
      );
      expect(extra).toBe(0);
    });
  }
});
