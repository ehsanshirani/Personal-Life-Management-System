"use client";

import Link from "next/link";
import { useState } from "react";
import messages from "@plms/shared/messages";
import {
  formatDate,
  fromIsoDate,
  weekdayOf,
  type CalendarMonth,
  type CalendarSystem,
} from "@plms/shared/calendar/calendar-system";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { tasksHref } from "@/modules/tasks/href";
import type { Task } from "@plms/shared/tasks/types";
import { DeleteDialog } from "@/shared/components/dialog";
import { card, primaryButton, quietButton } from "@/shared/components/styles";
import { toPersianDigits } from "@plms/shared/digits";
import {
  formatRecurrence,
  formatTime,
  isOnDay,
  type EventRange,
  type Occurrence,
  type PersonalEvent,
} from "@plms/shared/events/types";
import { EventForm } from "./event-form";

const t = messages.events;
const VISIBLE_ITEMS = 3;

type OpenDialog =
  { kind: "create" } | { kind: "edit" | "delete"; event: PersonalEvent } | null;

interface CalendarViewProps extends EventRange {
  days: IsoDate[];
  month: CalendarMonth;
  system: CalendarSystem;
  tasks: Task[];
  today: IsoDate;
  /** The day to open with. By default today, or the first of the month. */
  initialDay?: IsoDate;
}

export function CalendarView({
  days,
  month,
  system,
  events,
  occurrences,
  tasks,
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

  const eventsById = new Map(events.map((event) => [event.id, event]));
  const itemsOf = (day: IsoDate) => ({
    dayOccurrences: occurrences.filter((item) => isOnDay(item, day)),
    dayTasks: tasks.filter((task) => task.dueOn === day),
  });
  const weeks = Array.from({ length: days.length / 7 }, (_, index) =>
    days.slice(index * 7, index * 7 + 7),
  );
  const { dayOccurrences, dayTasks } = itemsOf(selected);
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
              {week.map((day) => {
                const items = itemsOf(day);
                return (
                  <td key={day} className="h-px p-0 align-top">
                    <DayButton
                      day={day}
                      system={system}
                      labels={[
                        ...items.dayOccurrences.map(
                          ({ eventId }) => eventsById.get(eventId)!.title,
                        ),
                        ...items.dayTasks.map((task) => task.title),
                      ]}
                      inMonth={isInMonth(day)}
                      isToday={day === today}
                      isSelected={day === selected}
                      onSelect={() => setSelected(day)}
                    />
                  </td>
                );
              })}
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

        {dayOccurrences.length + dayTasks.length === 0 ? (
          <p className={`${card} p-8 text-center text-subtle`}>{t.emptyDay}</p>
        ) : (
          <ul className={`${card} divide-y divide-border`}>
            {dayOccurrences.map((occurrence) => {
              const event = eventsById.get(occurrence.eventId)!;
              return (
                <EventRow
                  key={`${event.id} ${occurrence.startOn}`}
                  event={event}
                  occurrence={occurrence}
                  onEdit={() => setDialog({ kind: "edit", event })}
                  onDelete={() => setDialog({ kind: "delete", event })}
                />
              );
            })}
            {dayTasks.map((task) => (
              <li key={task.id} className="px-4 py-3">
                <Link
                  href={tasksHref("open")}
                  className="font-medium wrap-anywhere hover:underline"
                >
                  {task.title}
                </Link>
                <p className="text-sm text-subtle">{t.taskDue}</p>
              </li>
            ))}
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
  labels: string[];
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  onSelect: () => void;
}

function DayButton({
  day,
  system,
  labels,
  inMonth,
  isToday,
  isSelected,
  onSelect,
}: DayButtonProps) {
  const other = system === "jalali" ? "gregorian" : "jalali";
  const count = toPersianDigits(labels.length);
  const hidden = labels.length - VISIBLE_ITEMS;

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-current={isToday ? "date" : undefined}
      aria-label={[
        formatDate(day, system),
        labels.length > 0 && `${count} ${t.items}`,
      ]
        .filter(Boolean)
        .join(" · ")}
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
      {labels.length > 0 && (
        <>
          <span className="self-center rounded-full bg-primary px-1.5 text-xs text-on-primary sm:hidden">
            {count}
          </span>
          <span className="flex w-full flex-col gap-0.5 max-sm:hidden">
            {labels.slice(0, VISIBLE_ITEMS).map((label, index) => (
              <span
                key={index}
                className="truncate rounded border-s-2 border-primary bg-background px-1.5 text-xs leading-5"
              >
                {label}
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
        <p className="font-medium wrap-anywhere">{event.title}</p>
        <p className="text-sm text-subtle">
          {formatTime(occurrence)}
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
