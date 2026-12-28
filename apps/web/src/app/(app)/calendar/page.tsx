import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import messages from "@plms/shared/messages";
import {
  CALENDAR_SYSTEMS,
  fromIsoDate,
  monthGrid,
  parseIsoDate,
  parseMonthKey,
  type CalendarMonth,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import { monthKey, today } from "@plms/shared/calendar/jalali";
import { MonthNav } from "@/modules/calendar/month-nav";
import { CalendarView } from "@/modules/events/components/calendar-view";
import { getEvents } from "@/modules/events/queries";
import { getTasks } from "@/modules/tasks/queries";
import { PageFrame } from "@/shared/components/page-frame";
import { quietButton } from "@/shared/components/styles";

const t = messages.calendar;
const MAX_TASKS = 200;

export const metadata: Metadata = { title: t.title };

function calendarHref(system: CalendarSystem, month?: CalendarMonth): string {
  const params = new URLSearchParams();
  if (system !== "jalali") params.set("system", system);
  if (month) params.set("month", monthKey(month));
  return params.size > 0 ? `/calendar?${params}` : "/calendar";
}

export default function CalendarPage(props: PageProps<"/calendar">) {
  return (
    <PageFrame title={t.title}>
      <Calendar searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Calendar({
  searchParams,
}: Pick<PageProps<"/calendar">, "searchParams">) {
  const params = await searchParams;
  await io(); // "Today" must be read for each request.
  const date = today();
  const system =
    CALENDAR_SYSTEMS.find((item) => item === params.system) ?? "jalali";
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value : undefined;
  };
  const day = parseIsoDate(read("day"));
  const month = day
    ? fromIsoDate(day, system)
    : (parseMonthKey(read("month"), system) ?? fromIsoDate(date, system));
  const days = monthGrid(month, system);
  const [from, to] = [days[0], days[days.length - 1]];
  const [{ events, occurrences }, tasks] = await Promise.all([
    getEvents({ from, to }),
    getTasks({
      view: "open",
      today: date,
      dueFrom: from,
      dueTo: to,
      limit: MAX_TASKS,
    }),
  ]);
  // Changing the calendar keeps today in view, or else the middle of the month.
  const current = fromIsoDate(date, system);
  const showsToday =
    current.year === month.year && current.month === month.month;
  const anchor = showsToday ? date : days[Math.floor(days.length / 2)];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <MonthNav
            month={month}
            system={system}
            href={(target) => calendarHref(system, target)}
          />
          <Link href={calendarHref(system)} className={quietButton}>
            {t.currentMonth}
          </Link>
        </div>
        <nav aria-label={t.systemLabel}>
          <ul className="flex gap-1">
            {CALENDAR_SYSTEMS.map((item) => (
              <li key={item}>
                <Link
                  href={calendarHref(item, fromIsoDate(anchor, item))}
                  aria-current={item === system ? "true" : undefined}
                  className={`${quietButton} aria-[current=true]:bg-muted aria-[current=true]:text-primary`}
                >
                  {t.systems[item]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <CalendarView
        key={`${system} ${monthKey(month)} ${day}`}
        days={days}
        month={{ year: month.year, month: month.month }}
        system={system}
        events={events}
        occurrences={occurrences}
        tasks={tasks.items}
        today={date}
        initialDay={day ?? undefined}
      />
    </div>
  );
}
