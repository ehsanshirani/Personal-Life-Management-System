import { describe, expect, it } from "vitest";
import messages from "../messages/fa.json";
import { formatDay, formatWeek } from "./task-weeks";

const { months } = messages.calendar;
const { to } = messages.events;

describe("formatDay", () => {
  it("has the Jalali day and month", () => {
    expect(formatDay("2026-12-22")).toBe(`\u06f1 ${months[9]}`);
  });
});

describe("formatWeek", () => {
  it("names a shared month once", () => {
    expect(formatWeek({ from: "2026-12-26", to: "2027-01-01" })).toBe(
      `\u06f5 ${to} \u06f1\u06f1 ${months[9]}`,
    );
  });

  it("names both months of a week that crosses them", () => {
    expect(formatWeek({ from: "2026-12-19", to: "2026-12-25" })).toBe(
      `\u06f2\u06f8 ${months[8]} ${to} \u06f4 ${months[9]}`,
    );
  });
});
