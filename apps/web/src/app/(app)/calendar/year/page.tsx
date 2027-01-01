import type { Metadata } from "next";
import { io } from "next/cache";
import type { AgendaKind } from "@plms/shared/agenda/agenda";
import {
  CALENDAR_SYSTEMS,
  fromIsoDate,
  isSupportedYear,
  parseIsoDate,
  yearRange,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import { today, type IsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import messages from "@plms/shared/messages";
import { CalendarHeader } from "@/modules/agenda/components/calendar-header";
import { YearLegend } from "@/modules/agenda/components/year-marks";
import { YearMonth } from "@/modules/agenda/components/year-month";
import { parseKinds, parseYear, yearHref } from "@/modules/agenda/href";
import { getAgenda } from "@/modules/agenda/queries";
import { PageFrame } from "@/shared/components/page-frame";
import { card } from "@/shared/components/styles";

const t = messages.calendar;

export const metadata: Metadata = { title: t.yearTitle };

export default function YearPage(props: PageProps<"/calendar/year">) {
  return (
    <PageFrame title={t.yearTitle}>
      <Year searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Year({
  searchParams,
}: Pick<PageProps<"/calendar/year">, "searchParams">) {
  const params = await searchParams;
  await io(); // "Today" must be read for each request.
  const date = today();
  const system =
    CALENDAR_SYSTEMS.find((item) => item === params.system) ?? "jalali";
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value : undefined;
  };
  const currentYear = fromIsoDate(date, system).year;
  const year =
    parseYear(read("year")) ??
    fromIsoDate(parseIsoDate(read("day")) ?? date, system).year;
  const kinds = parseKinds(read("kinds"));
  const isSupported = isSupportedYear(year, system);

  return (
    <div className="flex flex-col gap-4">
      <CalendarHeader
        view="year"
        system={system}
        kinds={kinds}
        // Another view opens with today, or else the first day of the year.
        day={
          isSupported && year !== currentYear
            ? yearRange(year, system).from
            : date
        }
        today={date}
        title={`${t.year} ${toPersianDigits(year)}`}
        navLabel={t.year}
        previous={{
          href: yearHref({ kinds, system, year: year - 1 }),
          label: t.previousYear,
        }}
        current={{
          href: yearHref({ kinds, system }),
          label: t.currentYear,
          isShown: year === currentYear,
        }}
        next={{
          href: yearHref({ kinds, system, year: year + 1 }),
          label: t.nextYear,
        }}
        hasAmounts={false}
      />
      {isSupported ? (
        <Months year={year} system={system} kinds={kinds} today={date} />
      ) : (
        <p className={`${card} p-8 text-center text-subtle`}>
          {t.unsupportedYear}
        </p>
      )}
    </div>
  );
}

interface MonthsProps {
  year: number;
  system: CalendarSystem;
  kinds: AgendaKind[];
  today: IsoDate;
}

async function Months({ year, system, kinds, today }: MonthsProps) {
  const range = yearRange(year, system);
  const agenda = await getAgenda({ ...range, kinds, today });
  const itemsByDay = new Map(agenda.map(({ date, items }) => [date, items]));

  return (
    <>
      <YearLegend />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {Array.from({ length: 12 }, (_, index) => (
          <YearMonth
            key={index}
            month={{ year, month: index + 1 }}
            system={system}
            kinds={kinds}
            itemsByDay={itemsByDay}
            today={today}
          />
        ))}
      </div>
    </>
  );
}
