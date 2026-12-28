import { describe, expect, it } from "vitest";
import { isOverdue, type Task } from "./types";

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
