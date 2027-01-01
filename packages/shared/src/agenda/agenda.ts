import { addDays } from "../calendar/calendar-system";
import type { IsoDate } from "../calendar/jalali";
import type { EventRange, Occurrence, PersonalEvent } from "../events/types";
import type { PlannedDue, PlannedTransaction } from "../finance/planned";
import { TASK_PRIORITIES, type Task } from "../tasks/types";

export const AGENDA_KINDS = ["event", "task", "payment"] as const;
export type AgendaKind = (typeof AGENDA_KINDS)[number];

/** The kinds share only a date. Each keeps its own object and its own page. */
export type AgendaItem = { key: string; date: IsoDate } & (
  | { kind: "event"; event: PersonalEvent; occurrence: Occurrence }
  | { kind: "task"; task: Task }
  | { kind: "payment"; planned: PlannedTransaction }
);

export interface AgendaDay {
  date: IsoDate;
  items: AgendaItem[];
}

interface AgendaSource extends EventRange {
  tasks: Task[];
  planned: PlannedTransaction[];
  due: PlannedDue[];
  from: IsoDate;
  to: IsoDate;
}

/** The days of the range that have something, with their items in order. */
export function buildAgenda({
  events,
  occurrences,
  tasks,
  planned,
  due,
  from,
  to,
}: AgendaSource): AgendaDay[] {
  const eventsById = new Map(events.map((event) => [event.id, event]));
  const plannedById = new Map(planned.map((item) => [item.id, item]));
  const itemsByDay = new Map<IsoDate, AgendaItem[]>();

  const add = (item: AgendaItem) => {
    if (item.date < from || item.date > to) return;
    const items = itemsByDay.get(item.date);
    if (items) items.push(item);
    else itemsByDay.set(item.date, [item]);
  };

  for (const occurrence of occurrences) {
    const event = eventsById.get(occurrence.eventId);
    if (!event) continue;
    const { startOn, startTime } = occurrence;
    const end = lastDay(occurrence);
    const last = end < to ? end : to;
    for (
      let date = startOn > from ? startOn : from;
      date <= last;
      date = addDays(date, 1)
    ) {
      // When clocks change, a daily event of another zone can be here twice.
      const key = `event ${event.id} ${startOn} ${startTime} ${date}`;
      add({ kind: "event", key, date, event, occurrence });
    }
  }
  for (const task of tasks) {
    if (!task.dueOn) continue;
    add({ kind: "task", key: `task ${task.id}`, date: task.dueOn, task });
  }
  for (const { plannedId, dueOn } of due) {
    // It can be missing when it was deleted between the two requests.
    const plan = plannedById.get(plannedId);
    if (!plan) continue;
    const key = `payment ${plannedId} ${dueOn}`;
    add({ kind: "payment", key, date: dueOn, planned: plan });
  }

  return [...itemsByDay]
    .map(([date, items]) => ({ date, items: items.sort(byOrder) }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** An event that ends at midnight takes nothing of the day that begins then. */
function lastDay({ startOn, endOn, endTime }: Occurrence): IsoDate {
  return endTime === "00:00" && endOn > startOn ? addDays(endOn, -1) : endOn;
}

/** Keeps only these kinds, and leaves out the days that become empty. */
export function filterAgenda(
  days: AgendaDay[],
  kinds: readonly AgendaKind[],
): AgendaDay[] {
  return days
    .map(({ date, items }) => ({
      date,
      items: items.filter(({ kind }) => kinds.includes(kind)),
    }))
    .filter(({ items }) => items.length > 0);
}

export function agendaTitle(item: AgendaItem): string {
  switch (item.kind) {
    case "event":
      return item.event.title;
    case "task":
      return item.task.title;
    case "payment":
      return item.planned.title;
  }
}

/** All-day events, timed events by time, payments, then tasks by priority. */
function sortKey(item: AgendaItem): string {
  switch (item.kind) {
    case "event": {
      const { startOn, startTime } = item.occurrence;
      if (startTime === null) return "0";
      // One that began on an earlier day is already running at midnight.
      return `1 ${startOn < item.date ? "00:00" : startTime}`;
    }
    case "payment":
      return "2";
    case "task":
      return `3 ${TASK_PRIORITIES.indexOf(item.task.priority)}`;
  }
}

function byOrder(a: AgendaItem, b: AgendaItem): number {
  const [first, second] = [sortKey(a), sortKey(b)];
  return first < second ? -1 : first > second ? 1 : 0;
}
