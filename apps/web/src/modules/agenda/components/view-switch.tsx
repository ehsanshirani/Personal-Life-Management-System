"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { AgendaKind } from "@plms/shared/agenda/agenda";
import {
  CALENDAR_SYSTEMS,
  parseIsoDate,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import messages from "@plms/shared/messages";
import { quietButton } from "@/shared/components/styles";
import { VIEW_HREFS, type CalendarViewName } from "../href";

const VIEWS: { view: CalendarViewName; label: string }[] = [
  { view: "year", label: messages.calendar.year },
  { view: "month", label: messages.calendar.month },
  { view: "week", label: messages.calendar.week },
  { view: "agenda", label: messages.agenda.title },
];

// Narrower on a phone, so that both choices fit in one row.
const option = `${quietButton} min-w-11 max-sm:px-2.5 aria-[current]:bg-muted aria-[current]:text-primary`;

export interface ViewSwitchProps {
  view: CalendarViewName;
  system: CalendarSystem;
  kinds: AgendaKind[];
  /** The day to keep in sight, unless the URL names one. */
  day: IsoDate;
  today: IsoDate;
}

/** Changes the view or the calendar system. Everything else stays. */
export function ViewSwitch({
  view: current,
  system,
  kinds,
  day,
  today,
}: ViewSwitchProps) {
  // The month view selects a day in the URL without asking the server.
  const param = useSearchParams().get("day") ?? undefined;
  const shown = parseIsoDate(param) ?? day;
  const place = { kinds, day: shown === today ? undefined : shown };

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-2">
      <nav aria-label={messages.agenda.viewLabel}>
        <ul className="flex gap-1">
          {VIEWS.map(({ view, label }) => (
            <li key={view}>
              <Link
                href={VIEW_HREFS[view]({ ...place, system })}
                aria-current={view === current ? "page" : undefined}
                className={option}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label={messages.calendar.systemLabel}>
        <ul className="flex gap-1">
          {CALENDAR_SYSTEMS.map((item) => (
            <li key={item}>
              <Link
                href={VIEW_HREFS[current]({ ...place, system: item })}
                aria-current={item === system ? "true" : undefined}
                className={option}
              >
                {messages.calendar.systems[item]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
