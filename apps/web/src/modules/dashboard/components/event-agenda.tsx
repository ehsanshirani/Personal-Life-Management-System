import Link from "next/link";
import messages from "@/messages/fa.json";
import { addDays, weekdayOf } from "@/modules/calendar/calendar-system";
import { formatDate, type IsoDate } from "@/modules/calendar/jalali";
import {
  formatTime,
  visibleDay,
  type EventRange,
} from "@/modules/events/types";
import { card } from "@/shared/components/styles";
import { toPersianDigits } from "@/shared/digits";

const LIMIT = 10;
const t = messages.dashboard;

interface EventAgendaProps extends EventRange {
  today: IsoDate;
}

export function EventAgenda({ events, occurrences, today }: EventAgendaProps) {
  if (occurrences.length === 0) {
    return (
      <p className={`${card} p-8 text-center text-subtle`}>{t.emptyEvents}</p>
    );
  }
  const titles = new Map(events.map((event) => [event.id, event.title]));
  const hidden = occurrences.length - LIMIT;

  return (
    <div className={card}>
      <ul className="divide-y divide-border">
        {occurrences.slice(0, LIMIT).map((occurrence) => {
          const day = visibleDay(occurrence, today);
          return (
            <li
              key={`${occurrence.eventId} ${occurrence.startOn}`}
              className="px-4 py-3"
            >
              <Link
                href={`/calendar?day=${day}`}
                className="font-medium wrap-anywhere hover:underline"
              >
                {titles.get(occurrence.eventId)}
              </Link>
              <p className="text-sm text-subtle">
                {dayName(day, today)} · {formatTime(occurrence)}
              </p>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && (
        <p className="border-t border-border px-4 py-3 text-sm text-subtle">
          {toPersianDigits(hidden)} {t.more}
        </p>
      )}
    </div>
  );
}

function dayName(day: IsoDate, today: IsoDate): string {
  if (day === today) return messages.calendar.today;
  if (day === addDays(today, 1)) return messages.calendar.tomorrow;
  return `${messages.calendar.weekdays[weekdayOf(day)]} ${formatDate(day)}`;
}
