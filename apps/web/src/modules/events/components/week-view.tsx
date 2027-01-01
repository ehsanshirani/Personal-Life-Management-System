"use client";

import { useState } from "react";
import type {
  AgendaDay,
  AgendaItem,
  AgendaKind,
} from "@plms/shared/agenda/agenda";
import {
  formatDate,
  weekdayOf,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { DayOccasions } from "@/modules/agenda/components/day-occasions";
import { calendarHref } from "@/modules/agenda/href";
import { primaryButton, quietButton } from "@/shared/components/styles";
import Link from "next/link";
import { DayItems } from "./day-items";
import { EventDialogs, type EventDialog } from "./event-dialogs";
import { WeekGrid } from "./week-grid";

const t = messages.events;

interface WeekViewProps {
  days: IsoDate[];
  /** The day of a new event. */
  day: IsoDate;
  system: CalendarSystem;
  agenda: AgendaDay[];
  kinds: AgendaKind[];
  /** Some kinds are switched off. */
  isFiltered: boolean;
  accounts: Account[];
  today: IsoDate;
}

export function WeekView({
  days,
  day: placeDay,
  system,
  agenda,
  kinds,
  isFiltered,
  accounts,
  today,
}: WeekViewProps) {
  const [dialog, setDialog] = useState<EventDialog | null>(null);
  const itemsByDay = new Map(agenda.map(({ date, items }) => [date, items]));
  const week: { day: IsoDate; items: AgendaItem[]; href: string }[] = days.map(
    (day) => ({
      day,
      items: itemsByDay.get(day) ?? [],
      href: calendarHref({ kinds, system, day }),
    }),
  );
  const other = system === "jalali" ? "gregorian" : "jalali";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 max-md:hidden">
        <p className="text-sm text-subtle">
          {agenda.length > 0
            ? messages.calendar.pickHour
            : isFiltered
              ? messages.agenda.emptyFiltered
              : messages.calendar.emptyWeek}
        </p>
        <button
          type="button"
          className={primaryButton}
          onClick={() => setDialog({ kind: "create", day: placeDay })}
        >
          {t.new}
        </button>
      </div>
      <WeekGrid week={week} system={system} today={today} onOpen={setDialog} />

      <div className="flex flex-col gap-6 md:hidden">
        {week.map(({ day, items, href }) => {
          const name = messages.calendar.weekdays[weekdayOf(day)];
          return (
            <section key={day} aria-labelledby={`list-${day}`}>
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <h2 id={`list-${day}`} className="font-bold">
                    <Link
                      href={href}
                      aria-current={day === today ? "date" : undefined}
                      className="inline-flex min-h-11 items-center hover:underline"
                    >
                      {name} {formatDate(day, system)}
                    </Link>
                    {day === today && (
                      <span className="font-normal text-primary">
                        {" "}
                        · {messages.calendar.today}
                      </span>
                    )}
                  </h2>
                  <p className="text-sm text-subtle">
                    {formatDate(day, other)}
                  </p>
                  <DayOccasions day={day} />
                </div>
                <button
                  type="button"
                  className={`${quietButton} shrink-0`}
                  aria-label={`${t.new} · ${name}`}
                  onClick={() => setDialog({ kind: "create", day })}
                >
                  {t.new}
                </button>
              </div>
              {items.length > 0 ? (
                <DayItems
                  items={items}
                  accounts={accounts}
                  today={today}
                  onOpen={setDialog}
                />
              ) : (
                <p className="text-sm text-subtle">
                  {isFiltered ? messages.agenda.emptyFiltered : t.emptyDay}
                </p>
              )}
            </section>
          );
        })}
      </div>

      <EventDialogs dialog={dialog} system={system} onChange={setDialog} />
    </div>
  );
}
