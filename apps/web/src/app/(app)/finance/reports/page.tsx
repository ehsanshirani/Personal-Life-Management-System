import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import messages from "@plms/shared/messages";
import {
  formatMonth,
  fromIsoDate,
  monthKey,
  monthRange,
  parseMonthKey,
  today,
  type JalaliMonth,
} from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import {
  currenciesOf,
  monthsIn,
  summarizePeriod,
  type CurrencyMonth,
} from "@plms/shared/finance/reports";
import type { Currency } from "@plms/shared/finance/types";
import { MonthNav } from "@/modules/calendar/month-nav";
import { ExpenseBreakdown } from "@/modules/finance/components/expense-breakdown";
import { Money } from "@/modules/finance/components/money";
import { ReportChart } from "@/modules/finance/components/report-chart";
import { ReportTable } from "@/modules/finance/components/report-table";
import { getMonthlyReport } from "@/modules/finance/report-queries";
import { PageFrame } from "@/shared/components/page-frame";
import { card, quietButton } from "@/shared/components/styles";

const t = messages.reports;
const PERIODS = [6, 12];

export const metadata: Metadata = { title: t.title };

const reportHref = (month: JalaliMonth, period: number) =>
  `/finance/reports?month=${monthKey(month)}&months=${period}`;

export default function ReportsPage(props: PageProps<"/finance/reports">) {
  return (
    <PageFrame title={t.title}>
      <Reports searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Reports({
  searchParams,
}: Pick<PageProps<"/finance/reports">, "searchParams">) {
  const params = await searchParams;
  await io(); // "Today" must be read for each request.
  const date = today();
  const month =
    parseMonthKey(
      typeof params.month === "string" ? params.month : undefined,
    ) ?? fromIsoDate(date);
  const period =
    PERIODS.find((item) => String(item) === params.months) ?? PERIODS[0];
  const { to } = monthRange(month);
  const report = await getMonthlyReport({ until: to, months: period });
  const currencies = currenciesOf(report);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <MonthNav month={month} href={(target) => reportHref(target, period)} />
        <nav aria-label={t.period}>
          <ul className="flex gap-1">
            {PERIODS.map((item) => (
              <li key={item}>
                <Link
                  href={reportHref(month, item)}
                  aria-current={item === period ? "true" : undefined}
                  className={`${quietButton} aria-[current=true]:bg-muted aria-[current=true]:text-primary`}
                >
                  {toPersianDigits(item)} {messages.calendar.month}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {date <= to && <p className="text-sm text-subtle">{t.monthOpen}</p>}
      {currencies.length === 0 ? (
        <p className={`${card} p-8 text-center text-subtle`}>{t.empty}</p>
      ) : (
        currencies.map((currency) => (
          <CurrencyReport
            key={currency}
            currency={currency}
            months={monthsIn(report, currency)}
            month={month}
          />
        ))
      )}
    </div>
  );
}

function CurrencyReport({
  currency,
  months,
  month,
}: {
  currency: Currency;
  months: CurrencyMonth[];
  month: JalaliMonth;
}) {
  const { net, monthCount, averageExpense } = summarizePeriod(months, currency);
  const [previous, current] = months.slice(-2);

  return (
    <section aria-labelledby={currency} className="flex flex-col gap-4">
      <h2 id={currency} className="text-lg font-bold">
        {messages.currency[currency]}
      </h2>
      <dl className={`${card} grid gap-4 p-4 sm:grid-cols-2`}>
        <div>
          <dt className="mb-1 text-sm text-subtle">{t.averageExpense}</dt>
          <dd>
            <Money
              amount={averageExpense}
              currency={currency}
              className="text-xl font-bold"
            />
            <p className="text-sm text-subtle">
              {t.basedOn} {toPersianDigits(monthCount)} {t.usedMonths}
            </p>
          </dd>
        </div>
        <div>
          <dt className="mb-1 text-sm text-subtle">{t.periodNet}</dt>
          <dd>
            <Money
              amount={net}
              currency={currency}
              className="text-xl font-bold"
            />
          </dd>
        </div>
      </dl>
      <div className={`${card} flex flex-col gap-6 p-4`}>
        <h3 className="font-bold">{t.byMonth}</h3>
        <ReportChart months={months} currency={currency} />
        <ReportTable months={months} currency={currency} />
      </div>
      <div className={`${card} p-4`}>
        <h3 className="mb-3 font-bold">
          {t.expensesOf} {formatMonth(month)}
        </h3>
        <ExpenseBreakdown
          current={current}
          previous={previous}
          currency={currency}
        />
      </div>
    </section>
  );
}
