import { today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import {
  amount,
  button,
  create,
  createAccount,
  expect,
  open,
  openDialog,
  rial,
  row,
  submit,
  test,
} from "./fixtures";

test("creates, searches, and pins a note", async ({ page }) => {
  const t = messages.notes;
  await open(page, "/notes");
  for (const [title, body] of [
    ["Recipes", "Saffron rice"],
    ["Books", "The Shahnameh"],
  ]) {
    const dialog = await openDialog(page, t.new);
    await dialog.getByLabel(t.name).fill(title);
    await dialog.getByLabel(t.body, { exact: true }).fill(body);
    await submit(dialog);
    await expect(row(page, title)).toContainText(body);
  }
  const titles = page.getByRole("main").getByRole("heading", { level: 2 });
  await expect(titles).toHaveText(["Books", "Recipes"]);

  await button(page, `${t.pin} Recipes`).click();
  await expect(titles).toHaveText(["Recipes", "Books"]);
  await expect(button(page, `${t.unpin} Recipes`)).toBeVisible();

  const search = page.getByRole("search");
  await search.getByLabel(t.search).fill("shahnameh");
  await button(search, t.search).click();
  await expect(titles).toHaveText(["Books"]);
  await search.getByLabel(t.search).fill("nothing like this");
  await button(search, t.search).click();
  await expect(page.getByText(t.noResults)).toBeVisible();
});

test("finds everything in one search", async ({ page }) => {
  const account = await createAccount(page, "Wedding savings", 1_000_000);
  await Promise.all([
    create(page, "/finance/transactions", {
      type: "expense",
      accountId: account.id,
      amount: rial(123_450),
      occurredOn: today(),
      description: "Wedding cake",
    }),
    create(page, "/tasks", { title: "Write the wedding invitations" }),
    create(page, "/events", {
      title: "Wedding dinner",
      startOn: today(),
      endOn: today(),
    }),
    create(page, "/notes", { title: "Wedding guests" }),
    create(page, "/notes", { title: "Something else" }),
  ]);

  await open(page, "/search");
  const search = page.getByRole("search");
  const find = async (text: string) => {
    await search.getByRole("searchbox").fill(text);
    await button(search, messages.nav.search).click();
  };
  await find("wedding");
  const results = page.getByRole("main").getByRole("listitem");
  for (const title of [
    "Wedding savings",
    "Wedding cake",
    "Write the wedding invitations",
    "Wedding dinner",
    "Wedding guests",
  ]) {
    await expect(results.filter({ hasText: title })).not.toHaveCount(0);
  }
  await expect(results.filter({ hasText: "Something else" })).toHaveCount(0);

  await find("123450");
  await expect(results).toHaveCount(1);
  await expect(amount(results, 123_450)).toBeVisible();
  await results.getByRole("link", { name: "Wedding cake" }).click();
  await expect(page).toHaveURL(/\/finance\/transactions/);
  await expect(row(page, "Wedding cake")).toBeVisible();
});
