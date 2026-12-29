import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import {
  AGENDA_KINDS,
  buildAgenda,
  filterAgenda,
} from "@plms/shared/agenda/agenda";
import {
  addDays,
  parseIsoDate,
  weekdayOf,
} from "@plms/shared/calendar/calendar-system";
import { formatDate, today, type IsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import { isOpen } from "@plms/shared/finance/planned";
import messages from "@plms/shared/messages";
import { AgendaControls } from "@/modules/agenda/components/agenda-controls";
import { AgendaRow } from "@/modules/agenda/components/agenda-row";
import { DayOccasions } from "@/modules/agenda/components/day-occasions";
import { ViewSwitch } from "@/modules/agenda/components/view-switch";
import { agendaHref, calendarHref, parseKinds } from "@/modules/agenda/href";
import { getEvents } from "@/modules/events/queries";
import {
  getAccounts,
  getPlanned,
  getPlannedDue,
} from "@/modules/finance/queries";
import { tasksHref } from "@/modules/tasks/href";
import { getTasks } from "@/modules/tasks/queries";
import { PageFrame } from "@/shared/components/page-frame";
import { card, quietButton } from "@/shared/components/styles";

const t = messages.agenda;
const DAYS = 30;
const MAX_TASKS = 200;

export const metadata: Metadata = { title: t.title };

export default function AgendaPage(props: PageProps<"/calendar/agenda">) {
  return (
    <PageFrame title={t.title}>
      <Agenda searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Agenda({
  searchParams,
}: Pick<PageProps<"/calendar/agenda">, "searchParams">) {
  const params = await searchParams;
  await io(); // "Today" must be read for each request.
  const date = today();
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value : undefined;
  };
  const from = parseIsoDate(read("from")) ?? date;
  const to = addDays(from, DAYS - 1);
  const kinds = parseKinds(read("kinds"));
  const startsToday = from === date;

  const [events, tasks, overdueTasks, planned, due, accounts] =
    await Promise.all([
      getEvents({ from, to }),
      getTasks({
        view: "open",
        today: date,
        dueFrom: from,
        dueTo: to,
        limit: MAX_TASKS,
      }),
      startsToday
        ? getTasks({ view: "overdue", today: date, limit: MAX_TASKS })
        : { items: [], total: 0 },
      getPlanned(),
      getPlannedDue({ from, to }),
      getAccounts(),
    ]);

  const days = filterAgenda(
    buildAgenda({ ...events, tasks: tasks.items, planned, due, from, to }),
    kinds,
  );
  // Due dates are settled in order, so the oldest one of a plan stands for all.
  const latePayments = startsToday
    ? planned.filter(isOpen).filter(({ nextOn }) => nextOn < date)
    : [];
  const overdue = filterAgenda(
    buildAgenda({
      events: [],
      occurrences: [],
      tasks: overdueTasks.items,
      planned,
      due: latePayments.map(({ id, nextOn }) => ({
        plannedId: id,
        dueOn: nextOn,
      })),
      from: "0001-01-01",
      to: addDays(date, -1),
    }),
    kinds,
  ).flatMap(({ items }) => items);
  const hiddenTasks = kinds.includes("task")
    ? tasks.total +
      overdueTasks.total -
      tasks.items.length -
      overdueTasks.items.length
    : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ViewSwitch
            current="agenda"
            monthHref={calendarHref({
              kinds,
              day: startsToday ? undefined : from,
            })}
            agendaHref={agendaHref(kinds, startsToday ? undefined : from)}
          />
          <nav aria-label={t.rangeLabel} className="flex items-center gap-1">
            <Link
              href={agendaHref(kinds, addDays(from, -DAYS))}
              className={quietButton}
            >
              {t.previous}
            </Link>
            <Link
              href={agendaHref(kinds)}
              aria-current={startsToday ? "true" : undefined}
              className={`${quietButton} aria-[current=true]:bg-muted aria-[current=true]:text-primary`}
            >
              {messages.calendar.today}
            </Link>
            <Link
              href={agendaHref(kinds, addDays(from, DAYS))}
              className={quietButton}
            >
              {t.next}
            </Link>
          </nav>
        </div>
        <AgendaControls kinds={kinds} />
        <p className="text-sm text-subtle">
          {formatDate(from)} {messages.events.to} {formatDate(to)}
        </p>
      </div>

      {overdue.length > 0 && (
        <section aria-labelledby="overdue">
          <h2 id="overdue" className="mb-2 font-bold text-danger">
            {t.overdue}
          </h2>
          <ul className={`${card} divide-y divide-border`}>
            {overdue.map((item) => (
              <AgendaRow
                key={item.key}
                item={item}
                accounts={accounts}
                today={date}
                showDate
              />
            ))}
          </ul>
        </section>
      )}

      {days.length === 0 && (
        <p className={`${card} p-8 text-center text-subtle`}>
          {kinds.length === AGENDA_KINDS.length ? t.empty : t.emptyFiltered}
        </p>
      )}
      {days.map((day) => (
        <section key={day.date} aria-labelledby={`day-${day.date}`}>
          <div className="mb-2">
            <h2 id={`day-${day.date}`} className="font-bold">
              {messages.calendar.weekdays[weekdayOf(day.date)]}{" "}
              {formatDate(day.date)}
              <NearDay day={day.date} today={date} />
            </h2>
            <DayOccasions day={day.date} />
          </div>
          <ul className={`${card} divide-y divide-border`}>
            {day.items.map((item) => (
              <AgendaRow
                key={item.key}
                item={item}
                accounts={accounts}
                today={date}
              />
            ))}
          </ul>
        </section>
      ))}

      {hiddenTasks > 0 && (
        <Link href={tasksHref("open")} className={`${quietButton} self-start`}>
          {toPersianDigits(hiddenTasks)} {t.moreTasks}
        </Link>
      )}
    </div>
  );
}

function NearDay({ day, today }: { day: IsoDate; today: IsoDate }) {
  const { today: todayLabel, tomorrow } = messages.calendar;
  const label =
    day === today ? todayLabel : day === addDays(today, 1) ? tomorrow : null;
  return label && <span className="font-normal text-primary"> · {label}</span>;
}
