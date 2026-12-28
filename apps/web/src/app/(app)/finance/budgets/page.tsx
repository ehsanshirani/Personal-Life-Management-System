import type { Metadata } from "next";
import { io } from "next/cache";
import {
  fromIsoDate,
  monthKey,
  monthRange,
  parseMonthKey,
  today,
} from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import { daysLeft } from "@plms/shared/finance/budgets";
import messages from "@plms/shared/messages";
import { MonthNav } from "@/modules/calendar/month-nav";
import { getBudgets } from "@/modules/finance/budget-queries";
import { BudgetList } from "@/modules/finance/components/budget-list";
import { getAccounts, getCategories } from "@/modules/finance/queries";
import { PageFrame } from "@/shared/components/page-frame";

const t = messages.budgets;

export const metadata: Metadata = { title: t.title };

export default function BudgetsPage(props: PageProps<"/finance/budgets">) {
  return (
    <PageFrame title={t.title}>
      <Budgets searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Budgets({
  searchParams,
}: Pick<PageProps<"/finance/budgets">, "searchParams">) {
  const { month: key } = await searchParams;
  await io(); // "Today" must be read for each request.
  const date = today();
  const month =
    parseMonthKey(typeof key === "string" ? key : undefined) ??
    fromIsoDate(date);
  const [budgets, categories, accounts] = await Promise.all([
    getBudgets(monthRange(month)),
    getCategories(),
    getAccounts(),
  ]);
  const days = daysLeft(month, date);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <MonthNav
          month={month}
          href={(target) => `/finance/budgets?month=${monthKey(target)}`}
        />
        {days !== null && (
          <p className="text-sm text-subtle">
            {days === 0 ? t.lastDay : `${toPersianDigits(days)} ${t.daysLeft}`}
          </p>
        )}
      </div>
      <BudgetList
        budgets={budgets}
        categories={categories}
        accounts={accounts}
        month={month}
      />
    </div>
  );
}
