import Link from "next/link";
import type { MouseEvent } from "react";
import { agendaTitle, type AgendaItem } from "@plms/shared/agenda/agenda";
import {
  buildDayGrid,
  hourAt,
  visibleHours,
  type TimeBlock,
} from "@plms/shared/agenda/time-grid";
import {
  formatDate,
  fromIsoDate,
  weekdayOf,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { formatOccasion } from "@plms/shared/calendar/occasions/occasions";
import { toPersianDigits } from "@plms/shared/digits";
import { formatTime } from "@plms/shared/events/types";
import messages from "@plms/shared/messages";
import { KindMark } from "@/modules/agenda/components/kind-mark";
import { dayInfo } from "@/modules/agenda/day-info";
import { itemHref } from "@/modules/agenda/href";
import { card } from "@/shared/components/styles";
import type { EventDialog } from "./event-dialogs";

const t = messages.events;
/** The height of an hour. */
const HOUR = 4;
const rem = (minutes: number) => `${(minutes / 60) * HOUR}rem`;

type Hours = ReturnType<typeof visibleHours>;

interface WeekGridProps {
  /** With the link of each day to the month view. */
  week: { day: IsoDate; items: AgendaItem[]; href: string }[];
  system: CalendarSystem;
  today: IsoDate;
  onOpen: (dialog: EventDialog) => void;
}

/**
 * The hours of a week, from the md breakpoint on. The days share the three
 * rows of the grid, but each keeps its content together for a screen reader.
 */
export function WeekGrid({ week, system, today, onOpen }: WeekGridProps) {
  const days = week.map(({ items, ...day }) => ({
    ...day,
    ...buildDayGrid(items),
  }));
  const hours = visibleHours(days.flatMap(({ blocks }) => blocks));

  return (
    <div
      className={`${card} grid grid-cols-[3.25rem_repeat(7,minmax(0,1fr))] grid-rows-[repeat(3,auto)] overflow-hidden max-md:hidden`}
    >
      <div
        aria-hidden
        className="row-span-3 grid grid-rows-subgrid text-xs text-subtle"
      >
        <span />
        <span className="border-t border-border px-1 py-2">{t.allDay}</span>
        <HourLabels hours={hours} />
      </div>
      {days.map(({ day, href, untimed, blocks }) => (
        <section
          key={day}
          aria-labelledby={`grid-${day}`}
          className={`row-span-3 grid min-w-0 grid-rows-subgrid border-s border-border ${day === today ? "bg-primary/5" : ""}`}
        >
          <DayHeader day={day} system={system} today={today} href={href} />
          <ul className="flex flex-col gap-1 border-t border-border p-1">
            {untimed.map((item) => (
              <li key={item.key}>
                <UntimedItem item={item} onOpen={onOpen} />
              </li>
            ))}
          </ul>
          <DayHours
            day={day}
            system={system}
            blocks={blocks}
            hours={hours}
            onOpen={onOpen}
          />
        </section>
      ))}
    </div>
  );
}

function HourLabels({ hours }: { hours: Hours }) {
  return (
    <div className="border-t border-border">
      {Array.from({ length: hours.to - hours.from }, (_, index) => (
        <span
          key={index}
          className="block px-1 pt-1"
          style={{ height: rem(60) }}
        >
          {toPersianDigits(`${hours.from + index}:00`)}
        </span>
      ))}
    </div>
  );
}

interface DayHeaderProps {
  day: IsoDate;
  system: CalendarSystem;
  today: IsoDate;
  href: string;
}

function DayHeader({ day, system, today, href }: DayHeaderProps) {
  const other = system === "jalali" ? "gregorian" : "jalali";
  const { occasions, isHoliday, isDayOff } = dayInfo(day);
  const isToday = day === today;
  const name = messages.calendar.weekdays[weekdayOf(day)];
  const numberColor = isToday
    ? "bg-primary font-bold text-on-primary"
    : isDayOff
      ? "text-holiday"
      : "";

  return (
    <div className="p-1 text-center">
      <h2 id={`grid-${day}`}>
        <Link
          href={href}
          aria-current={isToday ? "date" : undefined}
          aria-label={[
            `${name} ${formatDate(day, system)}`,
            ...(isDayOff && !isHoliday ? [messages.occasions.holiday] : []),
          ].join(" · ")}
          className="flex flex-col items-center rounded-lg p-1 hover:bg-muted"
        >
          <span className="text-sm">{name}</span>
          <span
            className={`flex size-8 items-center justify-center rounded-full text-lg ${numberColor}`}
          >
            {toPersianDigits(fromIsoDate(day, system).day)}
          </span>
          <span className="text-xs text-subtle">{shortDate(day, other)}</span>
        </Link>
      </h2>
      <ul className="text-xs">
        {occasions.map((occasion) => (
          <li
            key={occasion.id}
            className={`wrap-anywhere ${occasion.holiday ? "font-medium text-holiday" : "text-subtle"}`}
          >
            {formatOccasion(occasion)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Without the year, for which a column is too narrow. */
function shortDate(day: IsoDate, system: CalendarSystem): string {
  const date = fromIsoDate(day, system);
  const { months, gregorianMonths } = messages.calendar;
  const names = system === "jalali" ? months : gregorianMonths;
  return `${toPersianDigits(date.day)} ${names[date.month - 1]}`;
}

interface UntimedItemProps {
  item: AgendaItem;
  onOpen: (dialog: EventDialog) => void;
}

const chip =
  "flex min-h-11 w-full cursor-pointer items-center gap-1 rounded border border-border bg-background px-1 text-start text-xs hover:bg-muted";

function UntimedItem({ item, onOpen }: UntimedItemProps) {
  const content = (
    <>
      <KindMark kind={item.kind} />
      <span className="sr-only">{messages.agenda.kinds[item.kind]}</span>
      <span className="line-clamp-2 min-w-0 wrap-anywhere">
        {agendaTitle(item)}
      </span>
    </>
  );
  if (item.kind !== "event") {
    return (
      <Link href={itemHref(item)} title={agendaTitle(item)} className={chip}>
        {content}
      </Link>
    );
  }
  const { event, occurrence } = item;
  return (
    <button
      type="button"
      title={event.title}
      className={chip}
      onClick={() => onOpen({ kind: "details", event, occurrence })}
    >
      {content}
    </button>
  );
}

interface DayHoursProps {
  day: IsoDate;
  system: CalendarSystem;
  blocks: TimeBlock[];
  hours: Hours;
  onOpen: (dialog: EventDialog) => void;
}

function DayHours({ day, system, blocks, hours, onOpen }: DayHoursProps) {
  function create(event: MouseEvent<HTMLButtonElement>) {
    // The keyboard has no place on the column, so the form starts without one.
    if (event.detail === 0) return onOpen({ kind: "create", day });
    const { top, height } = event.currentTarget.getBoundingClientRect();
    const part = (event.clientY - top) / height;
    onOpen({ kind: "create", day, hour: hourAt(part, hours) });
  }

  return (
    <div
      className="relative border-t border-border"
      style={{ height: rem((hours.to - hours.from) * 60) }}
    >
      <button
        type="button"
        aria-label={`${t.new} · ${messages.calendar.weekdays[weekdayOf(day)]} ${formatDate(day, system)}`}
        onClick={create}
        className="absolute inset-0 cursor-pointer -outline-offset-2! hover:bg-muted/40"
        style={{
          backgroundImage: `repeating-linear-gradient(transparent 0 calc(${HOUR}rem - 1px), var(--border) calc(${HOUR}rem - 1px) ${HOUR}rem)`,
        }}
      />
      <ul>
        {blocks.map(({ item, start, end, lane, lanes }) => (
          <li
            key={item.key}
            className="absolute p-px focus-within:z-10 hover:z-10"
            style={{
              top: rem(start - hours.from * 60),
              height: rem(end - start),
              insetInlineStart: `${(lane / lanes) * 100}%`,
              width: `${100 / lanes}%`,
            }}
          >
            <button
              type="button"
              title={`${item.event.title} · ${formatTime(item.occurrence)}`}
              onClick={() =>
                onOpen({
                  kind: "details",
                  event: item.event,
                  occurrence: item.occurrence,
                })
              }
              className="flex size-full cursor-pointer flex-col overflow-hidden rounded border border-primary bg-surface px-1 text-start text-xs hover:bg-muted"
            >
              <span className="max-w-full shrink-0 truncate font-medium">
                {item.event.title}
              </span>
              <span className="text-subtle">{formatTime(item.occurrence)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
