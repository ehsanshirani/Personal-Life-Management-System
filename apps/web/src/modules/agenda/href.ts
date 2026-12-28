import { AGENDA_KINDS, type AgendaKind } from "@plms/shared/agenda/agenda";
import type {
  CalendarMonth,
  CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import { monthKey, type IsoDate } from "@plms/shared/calendar/jalali";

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

interface CalendarPlace {
  kinds: AgendaKind[];
  system?: CalendarSystem;
  /** By default the current month. */
  month?: CalendarMonth;
  /** Opens the month of this day, with the day selected. */
  day?: IsoDate;
}

export function calendarHref({
  kinds,
  system = "jalali",
  month,
  day,
}: CalendarPlace): string {
  const params = new URLSearchParams();
  if (system !== "jalali") params.set("system", system);
  if (month) params.set("month", monthKey(month));
  if (day) params.set("day", day);
  setKinds(params, kinds);
  return withQuery("/calendar", params);
}

/** From today by default. */
export function agendaHref(kinds: AgendaKind[], from?: IsoDate): string {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  setKinds(params, kinds);
  return withQuery("/calendar/agenda", params);
}
