import type { Metadata } from "next";
import { io } from "next/cache";
import { AGENDA_KINDS } from "@plms/shared/agenda/agenda";
import messages from "@plms/shared/messages";
import {
  CALENDAR_SYSTEMS,
  formatMonth,
  fromIsoDate,
  monthGrid,
  parseIsoDate,
  parseMonthKey,
  type CalendarMonth,
} from "@plms/shared/calendar/calendar-system";
import { shiftMonth, today } from "@plms/shared/calendar/jalali";
import { CalendarHeader } from "@/modules/agenda/components/calendar-header";
import { calendarHref, parseKinds } from "@/modules/agenda/href";
import { getAgenda } from "@/modules/agenda/queries";
import { CalendarView } from "@/modules/events/components/calendar-view";
import { getAccounts } from "@/modules/finance/queries";
import { PageFrame } from "@/shared/components/page-frame";

const t = messages.calendar;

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
  const day = parseIsoDate(read("day")) ?? date;
  // A day of another month can be selected without leaving the month.
  const month =
    parseMonthKey(read("month"), system) ?? fromIsoDate(day, system);
  const kinds = parseKinds(read("kinds"));
  const days = monthGrid(month, system);
  const [agenda, accounts] = await Promise.all([
    getAgenda({
      from: days[0],
      to: days[days.length - 1],
      kinds,
      today: date,
    }),
    getAccounts(),
  ]);
  const monthDays = days.filter(
    (item) => fromIsoDate(item, system).month === month.month,
  );
  const showsToday = monthDays.includes(date);
  const defaultDay = showsToday ? date : monthDays[0];
  const href = (target?: CalendarMonth) =>
    calendarHref({ kinds, system, month: target });

  return (
    <div className="flex flex-col gap-4">
      <CalendarHeader
        view="month"
        system={system}
        kinds={kinds}
        day={defaultDay}
        today={date}
        title={formatMonth(month, system)}
        navLabel={t.month}
        previous={{
          href: href(shiftMonth(month, -1)),
          label: t.previousMonth,
        }}
        current={{
          href: href(),
          label: t.currentMonth,
          isShown: showsToday,
        }}
        next={{ href: href(shiftMonth(month, 1)), label: t.nextMonth }}
      />
      <CalendarView
        days={days}
        month={{ year: month.year, month: month.month }}
        system={system}
        agenda={agenda}
        kinds={kinds}
        isFiltered={kinds.length < AGENDA_KINDS.length}
        accounts={accounts}
        today={date}
        defaultDay={defaultDay}
      />
    </div>
  );
}
