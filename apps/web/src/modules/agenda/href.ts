import {
  AGENDA_KINDS,
  type AgendaItem,
  type AgendaKind,
} from "@plms/shared/agenda/agenda";
import type {
  CalendarMonth,
  CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import { monthKey, type IsoDate } from "@plms/shared/calendar/jalali";
import { tasksHref } from "@/modules/tasks/href";

/** Every kind by default. An empty value means that all are switched off. */
export function parseKinds(value: string | undefined): AgendaKind[] {
  const names = value?.split(",") ?? [];
  const kinds = AGENDA_KINDS.filter((kind) => names.includes(kind));
  return kinds.length > 0 || value === "" ? kinds : [...AGENDA_KINDS];
}

export function setKinds(params: URLSearchParams, kinds: AgendaKind[]): void {
  if (kinds.length === AGENDA_KINDS.length) params.delete("kinds");
  else params.set("kinds", kinds.join(","));
}

export function withQuery(path: string, params: URLSearchParams): string {
  return params.size > 0 ? `${path}?${params}` : path;
}

/** What stays the same when the user goes to another view or period. */
interface Choices {
  kinds: AgendaKind[];
  /** By default Jalali. */
  system?: CalendarSystem;
}

/** Without a day, each view opens with today. */
interface DayPlace extends Choices {
  day?: IsoDate;
}

function placeHref(
  path: string,
  { kinds, system = "jalali" }: Choices,
  place: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  if (system !== "jalali") params.set("system", system);
  for (const [name, value] of Object.entries(place)) {
    if (value) params.set(name, value);
  }
  setKinds(params, kinds);
  return withQuery(path, params);
}

interface MonthPlace extends DayPlace {
  /** By default the month of the day. */
  month?: CalendarMonth;
}

export const calendarHref = ({ month, day, ...choices }: MonthPlace): string =>
  placeHref("/calendar", choices, { month: month && monthKey(month), day });

export const weekHref = ({ day, ...choices }: DayPlace): string =>
  placeHref("/calendar/week", choices, { day });

interface YearPlace extends DayPlace {
  /** By default the year of the day. */
  year?: number;
}

export const yearHref = ({ year, day, ...choices }: YearPlace): string =>
  placeHref("/calendar/year", choices, {
    year: year?.toString().padStart(4, "0"),
    day,
  });

/** The day is the first one of the list. */
export const agendaHref = ({ day, ...choices }: DayPlace): string =>
  placeHref("/calendar/agenda", choices, { from: day });

export const VIEW_HREFS = {
  year: yearHref,
  month: calendarHref,
  week: weekHref,
  agenda: agendaHref,
};
export type CalendarViewName = keyof typeof VIEW_HREFS;

/** It can be a year that the calendar does not support. */
export function parseYear(value: string | undefined): number | null {
  return value && /^\d{4}$/.test(value) ? Number(value) : null;
}

/** An event is on the page of its day. The others have pages of their own. */
export function itemHref(item: AgendaItem, system?: CalendarSystem): string {
  switch (item.kind) {
    case "event":
      return calendarHref({
        kinds: [...AGENDA_KINDS],
        system,
        day: item.date,
      });
    case "task":
      return tasksHref("open");
    case "payment":
      return "/finance/planned";
  }
}
