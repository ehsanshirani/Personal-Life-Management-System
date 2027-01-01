import { describe, expect, it } from "vitest";
import type { Occurrence, PersonalEvent } from "../events/types";
import type { PlannedTransaction } from "../finance/planned";
import type { Task, TaskPriority } from "../tasks/types";
import { agendaTitle, buildAgenda, filterAgenda } from "./agenda";

const DAY = "2026-12-29";

const event = (id: string): PersonalEvent => ({
  id,
  title: id,
  description: "",
  startOn: DAY,
  endOn: DAY,
  time: null,
  recurrence: null,
  reminders: [],
});
const occurrence = (
  eventId: string,
  change: Partial<Occurrence> = {},
): Occurrence => ({
  eventId,
  startOn: DAY,
  endOn: DAY,
  startTime: null,
  endTime: null,
  ...change,
});
const at = (time: string) => ({ startTime: time, endTime: "23:00" });
const task = (
  id: string,
  dueOn: string | null = DAY,
  priority: TaskPriority = "normal",
): Task => ({
  id,
  title: id,
  description: "",
  status: "todo",
  priority,
  startOn: null,
  dueOn,
  completedAt: null,
  reminders: [],
  tags: [],
  checklist: [],
  recurrence: null,
});
const planned = (id: string): PlannedTransaction => ({
  id,
  title: id,
  type: "expense",
  accountId: "a",
  amount: 1000,
  toAccountId: null,
  toAmount: null,
  categoryId: null,
  startOn: DAY,
  recurrence: null,
  nextOn: DAY,
  reminders: [],
});

const build = (source: Partial<Parameters<typeof buildAgenda>[0]>) =>
  buildAgenda({
    events: [],
    occurrences: [],
    tasks: [],
    planned: [],
    due: [],
    from: DAY,
    to: "2026-12-31",
    ...source,
  });
const summary = (days: ReturnType<typeof buildAgenda>) =>
  days.map(({ date, items }) => [date, ...items.map(agendaTitle)]);

describe("buildAgenda", () => {
  it("orders one day by kind, time, and priority", () => {
    const days = build({
      events: ["noon", "morning", "whole day"].map(event),
      occurrences: [
        occurrence("noon", at("12:00")),
        occurrence("morning", at("08:30")),
        occurrence("whole day"),
      ],
      tasks: [
        task("low", DAY, "low"),
        task("normal"),
        task("high", DAY, "high"),
      ],
      planned: [planned("rent")],
      due: [{ plannedId: "rent", dueOn: DAY }],
    });
    expect(summary(days)).toEqual([
      [DAY, "whole day", "morning", "noon", "rent", "high", "normal", "low"],
    ]);
  });

  it("has only days with items, in order of date", () => {
    const days = build({ tasks: [task("b", "2026-12-31"), task("a")] });
    expect(summary(days)).toEqual([
      [DAY, "a"],
      ["2026-12-31", "b"],
    ]);
    expect(build({})).toEqual([]);
  });

  it("shows a long event on each of its days inside the range", () => {
    const days = build({
      events: [event("trip"), event("early")],
      occurrences: [
        occurrence("early", {
          startOn: "2026-12-30",
          endOn: "2026-12-30",
          ...at("06:00"),
        }),
        occurrence("trip", {
          startOn: "2026-12-29",
          endOn: "2027-01-03",
          ...at("20:00"),
        }),
      ],
    });
    // From the second day on, the trip is running before anything else starts.
    expect(summary(days)).toEqual([
      [DAY, "trip"],
      ["2026-12-30", "trip", "early"],
      ["2026-12-31", "trip"],
    ]);
  });

  it("keeps apart two occurrences of an event that begin on one day", () => {
    const days = build({
      events: [event("call")],
      occurrences: [
        occurrence("call", at("00:45")),
        occurrence("call", at("22:45")),
      ],
    });
    const keys = days.flatMap(({ items }) => items.map(({ key }) => key));
    expect(new Set(keys).size).toBe(2);
  });

  it("leaves out the day that begins when an event ends", () => {
    const until = (startTime: string, endOn: string, endTime: string) =>
      build({
        events: [event("party")],
        occurrences: [occurrence("party", { startTime, endOn, endTime })],
      }).map(({ date }) => date);

    expect(until("22:00", "2026-12-30", "00:00")).toEqual([DAY]);
    expect(until("22:00", "2026-12-30", "00:01")).toEqual([DAY, "2026-12-30"]);
    expect(until("00:00", "2026-12-31", "00:00")).toEqual([DAY, "2026-12-30"]);
    // It takes no time at all, but it is on this day.
    expect(until("00:00", DAY, "00:00")).toEqual([DAY]);
    expect(
      build({
        events: [event("before")],
        occurrences: [
          occurrence("before", {
            startOn: "2026-12-28",
            startTime: "22:00",
            endTime: "00:00",
          }),
        ],
      }),
    ).toEqual([]);
  });

  it("starts an event from before the range on the first day", () => {
    const days = build({
      events: [event("trip")],
      occurrences: [
        occurrence("trip", { startOn: "2026-12-20", endOn: "2026-12-30" }),
      ],
    });
    expect(days.map(({ date }) => date)).toEqual([DAY, "2026-12-30"]);
  });

  it("gives every due date of a plan its own item and key", () => {
    const days = build({
      planned: [planned("rent")],
      due: [
        { plannedId: "rent", dueOn: DAY },
        { plannedId: "rent", dueOn: "2026-12-30" },
        { plannedId: "deleted", dueOn: DAY },
      ],
    });
    const items = days.flatMap(({ items }) => items);
    expect(items.map(({ date }) => date)).toEqual([DAY, "2026-12-30"]);
    expect(new Set(items.map(({ key }) => key)).size).toBe(2);
  });

  it("leaves out tasks without a due date or outside the range", () => {
    const tasks = [
      task("undated", null),
      task("before", "2026-12-28"),
      task("after", "2027-01-01"),
    ];
    expect(build({ tasks })).toEqual([]);
  });
});

describe("filterAgenda", () => {
  const days = build({
    tasks: [task("a"), task("b", "2026-12-30")],
    planned: [planned("rent")],
    due: [{ plannedId: "rent", dueOn: DAY }],
  });

  it("keeps the chosen kinds and drops days that become empty", () => {
    expect(summary(filterAgenda(days, ["payment"]))).toEqual([[DAY, "rent"]]);
    expect(summary(filterAgenda(days, ["event", "task"]))).toEqual([
      [DAY, "a"],
      ["2026-12-30", "b"],
    ]);
    expect(filterAgenda(days, [])).toEqual([]);
  });
});
