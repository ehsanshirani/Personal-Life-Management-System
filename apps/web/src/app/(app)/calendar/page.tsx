import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import {
  AGENDA_KINDS,
  buildAgenda,
  filterAgenda,
} from "@plms/shared/agenda/agenda";
import messages from "@plms/shared/messages";
import {
  CALENDAR_SYSTEMS,
  fromIsoDate,
  monthGrid,
  parseIsoDate,
  parseMonthKey,
} from "@plms/shared/calendar/calendar-system";
import { monthKey, today } from "@plms/shared/calendar/jalali";
import { AgendaControls } from "@/modules/agenda/components/agenda-controls";
import { ViewSwitch } from "@/modules/agenda/components/view-switch";
import { agendaHref, calendarHref, parseKinds } from "@/modules/agenda/href";
import { MonthNav } from "@/modules/calendar/month-nav";
import { CalendarView } from "@/modules/events/components/calendar-view";
import { getEvents } from "@/modules/events/queries";
import {
  getAccounts,
  getPlanned,
  getPlannedDue,
} from "@/modules/finance/queries";
import { getTasks } from "@/modules/tasks/queries";
import { PageFrame } from "@/shared/components/page-frame";
import { quietButton } from "@/shared/components/styles";

const t = messages.calendar;
const MAX_TASKS = 200;

export const metadata: Metadata = { title: t.title };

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
  const kinds = parseKinds(read("kinds"));
  const days = monthGrid(month, system);
  const [from, to] = [days[0], days[days.length - 1]];
  const [events, tasks, planned, due, accounts] = await Promise.all([
    getEvents({ from, to }),
    getTasks({
      view: "open",
      today: date,
      dueFrom: from,
      dueTo: to,
      limit: MAX_TASKS,
    }),
    getPlanned(),
    getPlannedDue({ from, to }),
    getAccounts(),
  ]);
  const agenda = filterAgenda(
    buildAgenda({ ...events, tasks: tasks.items, planned, due, from, to }),
    kinds,
  );
  // Changing the calendar keeps today in view, or else the middle of the month.
  const current = fromIsoDate(date, system);
  const showsToday =
    current.year === month.year && current.month === month.month;
  const anchor = showsToday ? date : days[Math.floor(days.length / 2)];
  const firstOfMonth = days.find(
    (item) => fromIsoDate(item, system).month === month.month,
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <MonthNav
            month={month}
            system={system}
            href={(target) => calendarHref({ kinds, system, month: target })}
          />
          <Link href={calendarHref({ kinds, system })} className={quietButton}>
            {t.currentMonth}
          </Link>
        </div>
        <ViewSwitch
          current="month"
          monthHref={calendarHref({ kinds, system, month })}
          agendaHref={agendaHref(kinds, showsToday ? undefined : firstOfMonth)}
        />
        <nav aria-label={t.systemLabel}>
          <ul className="flex gap-1">
            {CALENDAR_SYSTEMS.map((item) => (
              <li key={item}>
                <Link
                  href={calendarHref({
                    kinds,
                    system: item,
                    month: fromIsoDate(anchor, item),
                  })}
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
      <AgendaControls kinds={kinds} />
      <CalendarView
        key={`${system} ${monthKey(month)} ${day}`}
        days={days}
        month={{ year: month.year, month: month.month }}
        system={system}
        agenda={agenda}
        isFiltered={kinds.length < AGENDA_KINDS.length}
        accounts={accounts}
        today={date}
        initialDay={day ?? undefined}
      />
    </div>
  );
}
