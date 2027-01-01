import type { Metadata } from "next";
import { io } from "next/cache";
import { AGENDA_KINDS } from "@plms/shared/agenda/agenda";
import {
  addDays,
  CALENDAR_SYSTEMS,
  formatDate,
  parseIsoDate,
  weekOf,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import { today } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { CalendarHeader } from "@/modules/agenda/components/calendar-header";
import { parseKinds, weekHref } from "@/modules/agenda/href";
import { getAgenda } from "@/modules/agenda/queries";
import { WeekView } from "@/modules/events/components/week-view";
import { getAccounts } from "@/modules/finance/queries";
import { PageFrame } from "@/shared/components/page-frame";

const t = messages.calendar;

export const metadata: Metadata = { title: t.weekTitle };

export default function WeekPage(props: PageProps<"/calendar/week">) {
  return (
    <PageFrame title={t.weekTitle}>
      <Week searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Week({
  searchParams,
}: Pick<PageProps<"/calendar/week">, "searchParams">) {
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
  const kinds = parseKinds(read("kinds"));
  const days = weekOf(day);
  const [from, to] = [days[0], days[6]];
  const [agenda, accounts] = await Promise.all([
    getAgenda({ from, to, kinds, today: date }),
    getAccounts(),
  ]);
  const range = (calendar: CalendarSystem) =>
    `${formatDate(from, calendar)} ${messages.events.to} ${formatDate(to, calendar)}`;

  return (
    <div className="flex flex-col gap-4">
      <CalendarHeader
        view="week"
        system={system}
        kinds={kinds}
        day={day}
        today={date}
        title={range(system)}
        subtitle={range(system === "jalali" ? "gregorian" : "jalali")}
        navLabel={t.week}
        previous={{
          href: weekHref({ kinds, system, day: addDays(day, -7) }),
          label: t.previousWeek,
        }}
        current={{
          href: weekHref({ kinds, system }),
          label: t.currentWeek,
          isShown: days.includes(date),
        }}
        next={{
          href: weekHref({ kinds, system, day: addDays(day, 7) }),
          label: t.nextWeek,
        }}
      />
      <WeekView
        days={days}
        day={day}
        system={system}
        agenda={agenda}
        kinds={kinds}
        isFiltered={kinds.length < AGENDA_KINDS.length}
        accounts={accounts}
        today={date}
      />
    </div>
  );
}
