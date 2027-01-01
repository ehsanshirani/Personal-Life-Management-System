import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import type { ReactNode } from "react";
import messages from "@plms/shared/messages";
import {
  addDays,
  formatDate,
  weekdayOf,
} from "@plms/shared/calendar/calendar-system";
import {
  formatMonth,
  fromIsoDate,
  monthRange,
  today,
} from "@plms/shared/calendar/jalali";
import { formatLunarDate } from "@plms/shared/calendar/lunar";
import { DayOccasions } from "@/modules/agenda/components/day-occasions";
import { QuickCapture } from "@/modules/capture/quick-capture";
import { EventAgenda } from "@/modules/dashboard/components/event-agenda";
import { QuickAdd } from "@/modules/dashboard/components/quick-add";
import { TaskAgenda } from "@/modules/dashboard/components/task-agenda";
import { getEvents } from "@/modules/events/queries";
import { AccountBalances } from "@/modules/finance/components/account-balances";
import { PlannedAgenda } from "@/modules/finance/components/planned-agenda";
import { ownAccounts } from "@plms/shared/finance/accounts";
import { dueSoon } from "@plms/shared/finance/planned";
import { MonthTotals } from "@/modules/finance/components/month-totals";
import {
  getAccounts,
  getCategories,
  getPlanned,
  getSummary,
} from "@/modules/finance/queries";
import { DueReminders } from "@/modules/reminders/components/due-reminders";
import { getReminders } from "@/modules/reminders/queries";
import { getTasks } from "@/modules/tasks/queries";
import { tasksHref } from "@/modules/tasks/href";
import { PageFrame } from "@/shared/components/page-frame";
import { card, primaryButton, quietButton } from "@/shared/components/styles";
import { toPersianDigits } from "@plms/shared/digits";

const t = messages.dashboard;
const EVENT_DAYS = 7;
/** For each of overdue and today, so that one cannot hide the other. */
const TASK_LIMIT = 5;

export const metadata: Metadata = { title: t.title };

export default function DashboardPage() {
  return (
    <PageFrame title={t.title}>
      <Dashboard />
    </PageFrame>
  );
}

async function Dashboard() {
  await io(); // "Today" must be read for each request.
  const date = today();
  const [
    reminders,
    planned,
    overdue,
    dueToday,
    events,
    accounts,
    categories,
    summary,
  ] = await Promise.all([
    getReminders(),
    getPlanned(),
    getTasks({ view: "overdue", today: date, limit: TASK_LIMIT }),
    getTasks({ view: "today", today: date, limit: TASK_LIMIT }),
    getEvents({ from: date, to: addDays(date, EVENT_DAYS - 1) }),
    getAccounts(),
    getCategories(),
    getSummary(monthRange(fromIsoDate(date))),
  ]);
  const soon = dueSoon(planned, date);
  const openAccounts = ownAccounts(accounts);
  const tasks = [...overdue.items, ...dueToday.items];
  const hiddenTasks = overdue.total + dueToday.total - tasks.length;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-6">
        <div>
          <p className="text-lg font-bold">
            {messages.calendar.weekdays[weekdayOf(date)]}{" "}
            {formatDate(date, "jalali")}
          </p>
          <p className="text-sm text-subtle">
            {formatDate(date, "gregorian")} · {formatLunarDate(date)}
          </p>
          <DayOccasions day={date} />
        </div>
        <div className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
          <QuickCapture
            accounts={accounts}
            categories={categories}
            today={date}
          />
          <QuickAdd accounts={accounts} categories={categories} today={date} />
        </div>
      </div>

      {reminders.due.length > 0 && (
        <Section
          id="reminders"
          title={t.reminders}
          href="/reminders"
          link={t.allReminders}
        >
          <DueReminders reminders={reminders.due} />
        </Section>
      )}

      {soon.length > 0 && (
        <Section
          id="planned"
          title={t.planned}
          href="/finance/planned"
          link={t.allPlanned}
        >
          <PlannedAgenda planned={soon} accounts={accounts} today={date} />
        </Section>
      )}

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-6">
        <Section
          id="tasks"
          title={t.tasks}
          href={tasksHref("open")}
          link={t.allTasks}
        >
          <TaskAgenda tasks={tasks} today={date} />
          {hiddenTasks > 0 && (
            <p className="mt-2 text-sm text-subtle">
              {toPersianDigits(hiddenTasks)} {t.more}
            </p>
          )}
        </Section>
        <Section
          id="events"
          title={t.events}
          href="/calendar"
          link={t.openCalendar}
        >
          <EventAgenda {...events} today={date} />
        </Section>
      </div>

      <Section
        id="balances"
        title={t.balances}
        href="/finance"
        link={t.finance}
      >
        {openAccounts.length === 0 ? (
          <div className={`${card} flex flex-col items-center gap-4 p-8`}>
            <p>{messages.transactions.needAccount}</p>
            <Link href="/finance/accounts" className={primaryButton}>
              {messages.transactions.createAccount}
            </Link>
          </div>
        ) : (
          <AccountBalances accounts={openAccounts} />
        )}
      </Section>

      {accounts.length > 0 && (
        <Section
          id="month"
          title={`${t.month} ${formatMonth(fromIsoDate(date))}`}
        >
          {summary.currencies.length === 0 ? (
            <p className={`${card} p-8 text-center text-subtle`}>
              {t.emptyMonth}
            </p>
          ) : (
            <div className={`${card} divide-y divide-border`}>
              {summary.currencies.map((item) => (
                <MonthTotals key={item.currency} summary={item} />
              ))}
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

interface SectionProps {
  id: string;
  title: string;
  href?: string;
  link?: string;
  children: ReactNode;
}

function Section({ id, title, href, link, children }: SectionProps) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <div className="mb-3 flex min-h-11 items-center justify-between gap-2">
        <h2 id={id} className="text-lg font-bold">
          {title}
        </h2>
        {href && (
          <Link href={href} className={quietButton}>
            {link}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
