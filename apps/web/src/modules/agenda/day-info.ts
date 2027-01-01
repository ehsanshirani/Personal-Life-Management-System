import { AGENDA_KINDS, type AgendaItem } from "@plms/shared/agenda/agenda";
import {
  formatDate,
  weekdayOf,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import {
  formatOccasion,
  occasionsOn,
} from "@plms/shared/calendar/occasions/occasions";
import { toPersianDigits } from "@plms/shared/digits";
import messages from "@plms/shared/messages";

const FRIDAY = 6;

/** What a day is, apart from the plans of the user. */
export function dayInfo(day: IsoDate) {
  const occasions = occasionsOn(day);
  const isHoliday = occasions.some(({ holiday }) => holiday);
  return {
    occasions,
    isHoliday,
    isDayOff: isHoliday || weekdayOf(day) === FRIDAY,
  };
}

/** The kinds that the items have, with their number. */
export const countKinds = (items: AgendaItem[]) =>
  AGENDA_KINDS.map((kind) => ({
    kind,
    count: items.filter((item) => item.kind === kind).length,
  })).filter(({ count }) => count > 0);

/** In words, what a small cell of a day shows with signs and colors. */
export function dayLabel(
  day: IsoDate,
  system: CalendarSystem,
  items: AgendaItem[],
): string {
  const { occasions, isHoliday, isDayOff } = dayInfo(day);
  return [
    formatDate(day, system),
    ...(isDayOff && !isHoliday ? [messages.occasions.holiday] : []),
    ...occasions.map(formatOccasion),
    ...countKinds(items).map(
      ({ kind, count }) =>
        `${toPersianDigits(count)} ${messages.agenda.kinds[kind]}`,
    ),
  ].join(" \u00b7 ");
}
