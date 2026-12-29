import { describe, expect, it } from "vitest";
import { today as getToday } from "../calendar/jalali";
import { toLatinDigits } from "../digits";
import messages from "../messages/fa.json";
import { formatTaskDetails, isOverdue, toggleTask, type Task } from "./types";

const today = "2026-12-28";
const task = (overrides: Partial<Task>): Task => ({
  id: "1",
  title: "x",
  description: "",
  status: "todo",
  priority: "normal",
  startOn: null,
  dueOn: "2026-12-27",
  completedAt: null,
  reminders: [],
  tags: [],
  checklist: [],
  recurrence: null,
  ...overrides,
});

describe("isOverdue", () => {
  it("is true only for open tasks whose due date has passed", () => {
    expect(isOverdue(task({}), today)).toBe(true);
    expect(isOverdue(task({ status: "in_progress" }), today)).toBe(true);
    expect(isOverdue(task({ dueOn: today }), today)).toBe(false);
    expect(isOverdue(task({ dueOn: null }), today)).toBe(false);
    expect(isOverdue(task({ status: "done" }), today)).toBe(false);
    expect(isOverdue(task({ status: "canceled" }), today)).toBe(false);
  });
});

describe("formatTaskDetails", () => {
  it("shows only what differs from a plain task", () => {
    expect(formatTaskDetails(task({ dueOn: null }))).toBe("");
    const { priority, priorities, dueOn } = messages.tasks;
    const details = formatTaskDetails(task({ priority: "high" }));
    expect(toLatinDigits(details)).toMatch(
      new RegExp(`^${priority} ${priorities.high} \u00b7 ${dueOn}: 6 .+ 1405$`),
    );
  });

  it("shows the rule and the progress", () => {
    const details = formatTaskDetails(
      task({
        dueOn: null,
        checklist: [
          { text: "a", done: true },
          { text: "b", done: false },
        ],
        recurrence: {
          frequency: "weekly",
          interval: 2,
          calendar: "jalali",
          until: null,
        },
      }),
    );
    const { checklist, of } = messages.tasks;
    const { every, units } = messages.events;
    expect(toLatinDigits(details)).toBe(
      `${every} 2 ${units.weekly} \u00b7 ${checklist}: 1 ${of} 2`,
    );
  });
});

describe("toggleTask", () => {
  it("sends the date of the user only when the task is done", () => {
    expect(toggleTask(task({}), true).body).toEqual({
      status: "done",
      today: getToday(),
    });
    expect(toggleTask(task({}), false).body).toEqual({ status: "todo" });
  });
});
