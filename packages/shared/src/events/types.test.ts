import { describe, expect, it } from "vitest";
import messages from "../messages/fa.json";
import { toLatinDigits } from "../digits";
import {
  formatRecurrence,
  formatTime,
  isOnDay,
  visibleDay,
  type Occurrence,
  formatDay,
} from "./types";

const t = messages.events;
const occurrence = (overrides: Partial<Occurrence> = {}): Occurrence => ({
  eventId: "1",
  startOn: "2026-12-28",
  endOn: "2026-12-28",
  startTime: null,
  endTime: null,
  ...overrides,
});

describe("isOnDay", () => {
  it("includes the first and the last day", () => {
    const trip = occurrence({ endOn: "2026-12-30" });
    const days = ["27", "28", "29", "30", "31"].map((day) =>
      isOnDay(trip, `2026-12-${day}`),
    );
    expect(days).toEqual([false, true, true, true, false]);
  });
});

describe("visibleDay", () => {
  it("is the first day of the range for an event that has already started", () => {
    const trip = occurrence({ endOn: "2026-12-30" });
    expect(visibleDay(trip, "2026-12-29")).toBe("2026-12-29");
    expect(visibleDay(trip, "2026-12-27")).toBe("2026-12-28");
  });
});

describe("formatTime", () => {
  it("shows the end only when it differs from the start", () => {
    const at = (startTime: string, endTime: string) =>
      toLatinDigits(formatTime(occurrence({ startTime, endTime })));
    expect(formatTime(occurrence())).toBe(t.allDay);
    expect(at("09:00", "10:30")).toBe(`09:00 ${t.to} 10:30`);
    expect(at("09:00", "09:00")).toBe("09:00");
  });

  it("shows the dates of an event over several days", () => {
    const text = formatTime(
      occurrence({ endOn: "2026-12-29", startTime: "22:00", endTime: "01:00" }),
    );
    expect(toLatinDigits(text)).toMatch(/^7 .+ 1405 22:00 .+ 8 .+ 1405 01:00$/);
  });
});

describe("formatRecurrence", () => {
  it("names the calendar only where it matters", () => {
    const rule = { interval: 2, calendar: "gregorian", until: null } as const;
    const gregorian = messages.calendar.systems.gregorian;
    expect(formatRecurrence({ ...rule, frequency: "weekly" })).not.toContain(
      gregorian,
    );
    expect(formatRecurrence({ ...rule, frequency: "yearly" })).toContain(
      gregorian,
    );
  });
});

describe("formatDay", () => {
  it("names today and tomorrow, and dates the other days", () => {
    const today = "2026-12-28";
    expect(formatDay(today, today)).toBe(messages.calendar.today);
    expect(formatDay("2026-12-29", today)).toBe(messages.calendar.tomorrow);
    expect(toLatinDigits(formatDay("2027-01-03", today))).toMatch(
      new RegExp(`^${messages.calendar.weekdays[1]} 13 .+ 1405$`),
    );
  });
});
