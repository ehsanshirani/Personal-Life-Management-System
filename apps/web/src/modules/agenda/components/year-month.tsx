import Link from "next/link";
import type { AgendaItem, AgendaKind } from "@plms/shared/agenda/agenda";
import {
  fromIsoDate,
  monthGrid,
  type CalendarMonth,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import { monthKey, type IsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import messages from "@plms/shared/messages";
import { card } from "@/shared/components/styles";
import { dayInfo, dayLabel } from "../day-info";
import { calendarHref } from "../href";
import { HOLIDAY_RING, ItemDot } from "./year-marks";

interface YearMonthProps {
  month: CalendarMonth;
  system: CalendarSystem;
  kinds: AgendaKind[];
  itemsByDay: Map<IsoDate, AgendaItem[]>;
  today: IsoDate;
}

/**
 * The whole card leads to the month. On a phone the days are too small to
 * touch, so a touch on a day also opens the month.
 */
export function YearMonth({
  month,
  system,
  kinds,
  itemsByDay,
  today,
}: YearMonthProps) {
  const names = {
    jalali: messages.calendar.months,
    gregorian: messages.calendar.gregorianMonths,
  };
  const id = `month-${monthKey(month)}`;
  const days = monthGrid(month, system);
  const weeks = Array.from({ length: days.length / 7 }, (_, index) =>
    days.slice(index * 7, index * 7 + 7),
  );

  return (
    <section
      aria-labelledby={id}
      className={`${card} relative min-w-0 p-1.5 transition-colors hover:border-primary sm:p-3`}
    >
      <h2 id={id} className="font-bold">
        {/* 365 links would fetch too much ahead. */}
        <Link
          prefetch={false}
          href={calendarHref({ kinds, system, month })}
          className="flex min-h-11 items-center px-1 after:absolute after:inset-0 after:rounded-xl hover:underline"
        >
          {names[system][month.month - 1]}
        </Link>
      </h2>
      <table aria-labelledby={id} className="w-full table-fixed text-center">
        <thead>
          <tr>
            {messages.calendar.weekdays.map((name) => (
              <th
                key={name}
                scope="col"
                className="text-xs font-normal text-subtle"
              >
                <span aria-hidden>{name[0]}</span>
                <span className="sr-only">{name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => (
                <td key={day} className="p-0">
                  {fromIsoDate(day, system).month === month.month && (
                    <DayLink
                      day={day}
                      system={system}
                      kinds={kinds}
                      items={itemsByDay.get(day) ?? []}
                      isToday={day === today}
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

interface DayLinkProps {
  day: IsoDate;
  system: CalendarSystem;
  kinds: AgendaKind[];
  items: AgendaItem[];
  isToday: boolean;
}

function DayLink({ day, system, kinds, items, isToday }: DayLinkProps) {
  const { isHoliday, isDayOff } = dayInfo(day);
  const color = isToday
    ? "bg-primary font-bold text-on-primary"
    : isDayOff
      ? "text-holiday"
      : "";

  return (
    // The Tab key goes from month to month. 365 more stops would be a trap,
    // and the month view has every day.
    <Link
      prefetch={false}
      tabIndex={-1}
      href={calendarHref({ kinds, system, day })}
      aria-label={dayLabel(day, system, items)}
      aria-current={isToday ? "date" : undefined}
      className="relative z-10 flex flex-col items-center gap-0.5 rounded-lg py-0.5 hover:bg-muted max-sm:pointer-events-none"
    >
      <span
        className={`flex size-5 items-center justify-center rounded-full text-xs sm:size-7 sm:text-sm ${color} ${isHoliday ? HOLIDAY_RING : ""}`}
      >
        {toPersianDigits(fromIsoDate(day, system).day)}
      </span>
      <ItemDot isVisible={items.length > 0} />
    </Link>
  );
}
