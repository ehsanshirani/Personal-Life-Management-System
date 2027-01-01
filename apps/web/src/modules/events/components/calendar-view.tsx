"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  agendaTitle,
  type AgendaDay,
  type AgendaItem,
  type AgendaKind,
} from "@plms/shared/agenda/agenda";
import messages from "@plms/shared/messages";
import {
  formatDate,
  fromIsoDate,
  weekdayOf,
  type CalendarMonth,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import type { Account } from "@plms/shared/finance/types";
import { formatLunarDate } from "@plms/shared/calendar/lunar";
import { DayOccasions } from "@/modules/agenda/components/day-occasions";
import { KindMark } from "@/modules/agenda/components/kind-mark";
import { countKinds, dayInfo, dayLabel } from "@/modules/agenda/day-info";
import { calendarHref } from "@/modules/agenda/href";
import { card, primaryButton } from "@/shared/components/styles";
import { toPersianDigits } from "@plms/shared/digits";
import { DayItems } from "./day-items";
import { EventDialogs, type EventDialog } from "./event-dialogs";

const t = messages.events;
const VISIBLE_ITEMS = 3;

interface CalendarViewProps {
  days: IsoDate[];
  month: CalendarMonth;
  system: CalendarSystem;
  agenda: AgendaDay[];
  kinds: AgendaKind[];
  /** Some kinds are switched off. */
  isFiltered: boolean;
  accounts: Account[];
  today: IsoDate;
  /** The day that is selected when the URL names none. */
  defaultDay: IsoDate;
}

export function CalendarView({
  days,
  month,
  system,
  agenda,
  kinds,
  isFiltered,
  accounts,
  today,
  defaultDay,
}: CalendarViewProps) {
  const isInMonth = (day: IsoDate) =>
    fromIsoDate(day, system).month === month.month;
  // In the URL, so that the other views, a reload, and a link keep the day.
  const param = useSearchParams().get("day");
  const selected = days.find((day) => day === param) ?? defaultDay;
  const [dialog, setDialog] = useState<EventDialog | null>(null);

  function select(day: IsoDate) {
    // With the month, because a day of another month does not leave this one.
    const href = calendarHref({ kinds, system, month, day });
    window.history.replaceState(null, "", href);
  }

  const itemsByDay = new Map(agenda.map(({ date, items }) => [date, items]));
  const itemsOf = (day: IsoDate) => itemsByDay.get(day) ?? [];
  const weeks = Array.from({ length: days.length / 7 }, (_, index) =>
    days.slice(index * 7, index * 7 + 7),
  );
  const selectedItems = itemsOf(selected);
  const other = system === "jalali" ? "gregorian" : "jalali";

  return (
    <div className="flex flex-col gap-8">
      <table className={`${card} w-full table-fixed border-separate p-1`}>
        <thead>
          <tr>
            {messages.calendar.weekdays.map((name) => (
              <th
                key={name}
                scope="col"
                className="py-2 text-xs font-medium text-subtle sm:text-sm"
              >
                <span aria-hidden className="sm:hidden">
                  {name[0]}
                </span>
                <span className="max-sm:sr-only">{name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => (
                <td key={day} className="h-px p-0 align-top">
                  <DayButton
                    day={day}
                    system={system}
                    items={itemsOf(day)}
                    inMonth={isInMonth(day)}
                    isToday={day === today}
                    isSelected={day === selected}
                    onSelect={() => select(day)}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <section aria-labelledby="day" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div aria-live="polite">
            <h2 id="day" className="text-lg font-bold">
              {messages.calendar.weekdays[weekdayOf(selected)]}{" "}
              {formatDate(selected, system)}
            </h2>
            <p className="text-sm text-subtle">
              {formatDate(selected, other)} · {formatLunarDate(selected)}
            </p>
            <DayOccasions day={selected} />
          </div>
          <button
            type="button"
            className={primaryButton}
            onClick={() => setDialog({ kind: "create", day: selected })}
          >
            {t.new}
          </button>
        </div>

        {selectedItems.length === 0 ? (
          <p className={`${card} p-8 text-center text-subtle`}>
            {isFiltered ? messages.agenda.emptyFiltered : t.emptyDay}
          </p>
        ) : (
          <DayItems
            items={selectedItems}
            accounts={accounts}
            today={today}
            onOpen={setDialog}
          />
        )}
      </section>

      <EventDialogs dialog={dialog} system={system} onChange={setDialog} />
    </div>
  );
}

interface DayButtonProps {
  day: IsoDate;
  system: CalendarSystem;
  items: AgendaItem[];
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  onSelect: () => void;
}

function DayButton({
  day,
  system,
  items,
  inMonth,
  isToday,
  isSelected,
  onSelect,
}: DayButtonProps) {
  const other = system === "jalali" ? "gregorian" : "jalali";
  const hidden = items.length - VISIBLE_ITEMS;
  const { occasions, isHoliday, isDayOff } = dayInfo(day);
  // The days of other months stay subtle, and today has its own color.
  const numberColor = isToday
    ? "bg-primary font-bold text-on-primary"
    : isDayOff && inMonth
      ? "text-holiday"
      : "";

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-current={isToday ? "date" : undefined}
      aria-label={dayLabel(day, system, items)}
      onClick={onSelect}
      className={`flex h-full min-h-14 w-full cursor-pointer flex-col gap-1 rounded-lg border border-transparent p-1 text-start transition-colors hover:bg-muted aria-pressed:border-primary aria-pressed:bg-muted sm:min-h-28 sm:p-2 ${inMonth ? "" : "text-subtle"}`}
    >
      <span className="flex w-full items-center justify-between max-sm:flex-col">
        <span
          className={`flex size-7 items-center justify-center rounded-full ${numberColor}`}
        >
          {toPersianDigits(fromIsoDate(day, system).day)}
        </span>
        <span className="text-xs text-subtle max-sm:hidden">
          {toPersianDigits(fromIsoDate(day, other).day)}
        </span>
      </span>
      {isHoliday && (
        <span
          className={`self-center text-xs sm:hidden ${inMonth ? "text-holiday" : ""}`}
        >
          {messages.occasions.holiday}
        </span>
      )}
      {occasions.map(({ id, name, holiday }) => (
        <span
          key={id}
          className={`w-full truncate text-xs leading-5 max-sm:hidden ${holiday ? "font-medium" : ""} ${holiday && inMonth ? "text-holiday" : "text-subtle"}`}
        >
          {name}
        </span>
      ))}
      {items.length > 0 && (
        <>
          <span className="self-center rounded-full bg-primary px-1.5 text-xs text-on-primary sm:hidden">
            {toPersianDigits(items.length)}
          </span>
          <span className="flex justify-center gap-0.5 self-center sm:hidden">
            {countKinds(items).map(({ kind }) => (
              <KindMark key={kind} kind={kind} />
            ))}
          </span>
          <span className="flex w-full flex-col gap-0.5 max-sm:hidden">
            {items.slice(0, VISIBLE_ITEMS).map((item) => (
              <span
                key={item.key}
                className="flex items-center gap-1 rounded bg-background px-1 text-xs leading-5"
              >
                <KindMark kind={item.kind} />
                <span className="truncate">{agendaTitle(item)}</span>
              </span>
            ))}
            {hidden > 0 && (
              <span className="text-xs text-subtle">
                {toPersianDigits(hidden)} {t.more}
              </span>
            )}
          </span>
        </>
      )}
    </button>
  );
}
