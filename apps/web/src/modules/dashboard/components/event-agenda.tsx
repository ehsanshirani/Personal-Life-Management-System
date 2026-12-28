import Link from "next/link";
import messages from "@plms/shared/messages";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import {
  formatDay,
  formatTime,
  visibleDay,
  type EventRange,
} from "@plms/shared/events/types";
import { card } from "@/shared/components/styles";
import { toPersianDigits } from "@plms/shared/digits";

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
              key={`${occurrence.eventId} ${occurrence.startOn} ${occurrence.startTime}`}
              className="px-4 py-3"
            >
              <Link
                href={`/calendar?day=${day}`}
                className="font-medium wrap-anywhere hover:underline"
              >
                {titles.get(occurrence.eventId)}
              </Link>
              <p className="text-sm text-subtle">
                {formatDay(day, today)} · {formatTime(occurrence)}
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
