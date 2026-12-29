import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import messages from "@plms/shared/messages";
import { today } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import { CashFlow } from "@/modules/insights/components/cash-flow";
import { OpenTasks } from "@/modules/insights/components/open-tasks";
import { WeekChart } from "@/modules/insights/components/week-chart";
import { WeekTable } from "@/modules/insights/components/week-table";
import { getCashFlow, getTaskInsights } from "@/modules/insights/queries";
import { PageFrame } from "@/shared/components/page-frame";
import { card, secondaryButton } from "@/shared/components/styles";

const t = messages.insights;
const MONTHS = 6;
const WEEKS = 8;

export const metadata: Metadata = { title: t.title };

export default function InsightsPage() {
  return (
    <PageFrame title={t.title}>
      <Insights />
    </PageFrame>
  );
}

async function Insights() {
  await io(); // "Today" must be read for each request.
  const date = today();
  const [forecasts, { weeks, open }] = await Promise.all([
    getCashFlow({ from: date, months: MONTHS }),
    getTaskInsights({ until: date, weeks: WEEKS }),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="coming-months">
        <h2 id="coming-months" className="mb-3 text-lg font-bold">
          {t.comingMonths}
        </h2>
        <CashFlow forecasts={forecasts} monthCount={MONTHS} />
      </section>

      <section aria-labelledby="tasks" className="flex flex-col gap-6">
        <h2 id="tasks" className="text-lg font-bold">
          {messages.tasks.title}
        </h2>
        <div>
          <h3 className="mb-3 font-bold">{t.openTasks}</h3>
          <OpenTasks open={open} />
        </div>
        <div className={`${card} flex flex-col gap-6 p-4`}>
          <h3 className="font-bold">{t.completedByWeek}</h3>
          {weeks.some(({ completed }) => completed > 0) ? (
            <>
              <WeekChart weeks={weeks} />
              <WeekTable weeks={weeks} />
            </>
          ) : (
            <p className="text-subtle">
              {t.noCompleted.replace("{count}", toPersianDigits(WEEKS))}
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="more">
        <h2 id="more" className="mb-3 text-lg font-bold">
          {t.more}
        </h2>
        <ul className="flex flex-wrap gap-3">
          <li>
            <Link href="/finance/reports" className={secondaryButton}>
              {messages.reports.title}
            </Link>
          </li>
          <li>
            <Link href="/finance/budgets" className={secondaryButton}>
              {messages.budgets.title}
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
