"use client";

import { useState } from "react";
import {
  AGENDA_KINDS,
  agendaTitle,
  type AgendaDay,
  type AgendaItem,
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
import { AgendaRow } from "@/modules/agenda/components/agenda-row";
import { KindMark } from "@/modules/agenda/components/kind-mark";
import { DeleteDialog } from "@/shared/components/dialog";
import { card, primaryButton, quietButton } from "@/shared/components/styles";
import { toPersianDigits } from "@plms/shared/digits";
import {
  formatRecurrence,
  formatTime,
  type Occurrence,
  type PersonalEvent,
} from "@plms/shared/events/types";
import { EventForm } from "./event-form";

const t = messages.events;
const VISIBLE_ITEMS = 3;

type OpenDialog =
  { kind: "create" } | { kind: "edit" | "delete"; event: PersonalEvent } | null;

interface CalendarViewProps {
  days: IsoDate[];
  month: CalendarMonth;
  system: CalendarSystem;
  agenda: AgendaDay[];
  /** Some kinds are switched off. */
  isFiltered: boolean;
  accounts: Account[];
  today: IsoDate;
  /** The day to open with. By default today, or the first of the month. */
  initialDay?: IsoDate;
}

export function CalendarView({
  days,
  month,
  system,
  agenda,
  isFiltered,
  accounts,
  today,
  initialDay,
}: CalendarViewProps) {
  const isInMonth = (day: IsoDate) =>
    fromIsoDate(day, system).month === month.month;
  const [selected, setSelected] = useState(
    () =>
      initialDay ??
      (days.includes(today) && isInMonth(today)
        ? today
        : days.find(isInMonth)!),
  );
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const close = () => setDialog(null);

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
                    onSelect={() => setSelected(day)}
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
            <p className="text-sm text-subtle">{formatDate(selected, other)}</p>
          </div>
          <button
            type="button"
            className={primaryButton}
            onClick={() => setDialog({ kind: "create" })}
          >
            {t.new}
          </button>
        </div>

        {selectedItems.length === 0 ? (
          <p className={`${card} p-8 text-center text-subtle`}>
            {isFiltered ? messages.agenda.emptyFiltered : t.emptyDay}
          </p>
        ) : (
          <ul className={`${card} divide-y divide-border`}>
            {selectedItems.map((item) =>
              item.kind === "event" ? (
                <EventRow
                  key={item.key}
                  event={item.event}
                  occurrence={item.occurrence}
                  onEdit={() => setDialog({ kind: "edit", event: item.event })}
                  onDelete={() =>
                    setDialog({ kind: "delete", event: item.event })
                  }
                />
              ) : (
                <AgendaRow
                  key={item.key}
                  item={item}
                  accounts={accounts}
                  today={today}
                />
              ),
            )}
          </ul>
        )}
      </section>

      {(dialog?.kind === "create" || dialog?.kind === "edit") && (
        <EventForm
          event={dialog.kind === "edit" ? dialog.event : undefined}
          day={selected}
          system={system}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteDialog
          title={t.deleteTitle}
          body={dialog.event.recurrence ? t.deleteAllBody : t.deleteBody}
          path={`/events/${dialog.event.id}`}
          onClose={close}
        />
      )}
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
  const counts = AGENDA_KINDS.map((kind) => ({
    kind,
    count: items.filter((item) => item.kind === kind).length,
  })).filter(({ count }) => count > 0);

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-current={isToday ? "date" : undefined}
      aria-label={[
        formatDate(day, system),
        ...counts.map(
          ({ kind, count }) =>
            `${toPersianDigits(count)} ${messages.agenda.kinds[kind]}`,
        ),
      ].join(" · ")}
      onClick={onSelect}
      className={`flex h-full min-h-14 w-full cursor-pointer flex-col gap-1 rounded-lg border border-transparent p-1 text-start transition-colors hover:bg-muted aria-pressed:border-primary aria-pressed:bg-muted sm:min-h-28 sm:p-2 ${inMonth ? "" : "text-subtle"}`}
    >
      <span className="flex w-full items-center justify-between max-sm:flex-col">
        <span
          className={`flex size-7 items-center justify-center rounded-full ${isToday ? "bg-primary font-bold text-on-primary" : ""}`}
        >
          {toPersianDigits(fromIsoDate(day, system).day)}
        </span>
        <span className="text-xs text-subtle max-sm:hidden">
          {toPersianDigits(fromIsoDate(day, other).day)}
        </span>
      </span>
      {items.length > 0 && (
        <>
          <span className="self-center rounded-full bg-primary px-1.5 text-xs text-on-primary sm:hidden">
            {toPersianDigits(items.length)}
          </span>
          <span className="flex justify-center gap-0.5 self-center sm:hidden">
            {counts.map(({ kind }) => (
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

interface EventRowProps {
  event: PersonalEvent;
  occurrence: Occurrence;
  onEdit: () => void;
  onDelete: () => void;
}

function EventRow({ event, occurrence, onEdit, onDelete }: EventRowProps) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="flex items-center gap-2 font-medium">
          <KindMark kind="event" />
          <span className="min-w-0 wrap-anywhere">{event.title}</span>
        </p>
        <p className="text-sm text-subtle">
          {messages.agenda.kinds.event} · {formatTime(occurrence)}
          {event.recurrence && ` · ${formatRecurrence(event.recurrence)}`}
        </p>
        {event.description && (
          <p className="text-sm whitespace-pre-line text-subtle wrap-anywhere">
            {event.description}
          </p>
        )}
      </div>
      <div className="flex">
        <button
          type="button"
          className={quietButton}
          aria-label={`${messages.common.edit} ${event.title}`}
          onClick={onEdit}
        >
          {messages.common.edit}
        </button>
        <button
          type="button"
          className={quietButton}
          aria-label={`${messages.common.delete} ${event.title}`}
          onClick={onDelete}
        >
          {messages.common.delete}
        </button>
      </div>
    </li>
  );
}
