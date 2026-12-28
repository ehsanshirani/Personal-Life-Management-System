import { describe, expect, it } from "vitest";
import { toLatinDigits } from "../digits";
import messages from "../messages/fa.json";
import { formatTaskDetails, isOverdue, type Task } from "./types";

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
});
