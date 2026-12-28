import { describe, expect, it } from "vitest";
import messages from "../messages/fa.json";
import { toLatinDigits } from "../digits";
import {
  ALL_DAY_REMINDERS,
  formatInstant,
  formatReminderDetails,
  formatOffset,
  TIMED_REMINDERS,
  type Reminder,
} from "./types";

const { units, before, at, sameDay, atStart } = messages.reminders;
const timed = (minutes: number) => toLatinDigits(formatOffset(minutes, false));
const allDay = (minutes: number) => toLatinDigits(formatOffset(minutes, true));

describe("formatOffset", () => {
  it("uses the largest unit that fits", () => {
    expect(TIMED_REMINDERS.map(timed)).toEqual([
      atStart,
      `10 ${units.minute} ${before}`,
      `30 ${units.minute} ${before}`,
      `1 ${units.hour} ${before}`,
      `1 ${units.day} ${before}`,
      `1 ${units.week} ${before}`,
    ]);
    expect(timed(90)).toBe(`90 ${units.minute} ${before}`);
  });

  it("shows the day and the clock for all-day sources", () => {
    expect(ALL_DAY_REMINDERS.map(allDay)).toEqual([
      `${sameDay}${at} 09:00`,
      `1 ${units.day} ${before}${at} 09:00`,
      `3 ${units.day} ${before}${at} 09:00`,
      `1 ${units.week} ${before}${at} 09:00`,
    ]);
    expect(allDay(0)).toBe(`${sameDay}${at} 00:00`);
    expect(allDay(1440)).toBe(`1 ${units.day} ${before}${at} 00:00`);
    expect(allDay(15)).toBe(`1 ${units.day} ${before}${at} 23:45`);
  });
});

describe("formatInstant", () => {
  it("shows the date and time in Tehran", () => {
    // 01:00 on 8 Dey in Tehran.
    expect(toLatinDigits(formatInstant("2026-12-28T21:30:00.000Z"))).toMatch(
      /^8 .+ 1405.* 01:00$/,
    );
  });
});

describe("formatReminderDetails", () => {
  const reminder: Reminder = {
    id: "1",
    minutesBefore: 0,
    remindAt: "2026-12-28T00:00:00Z",
    source: { type: "event", id: "2", title: "x" },
    startOn: "2026-12-28",
    endOn: "2026-12-28",
    startTime: "09:00",
    endTime: "10:00",
  };
  const details = (change: Partial<Reminder>) =>
    toLatinDigits(formatReminderDetails({ ...reminder, ...change }));

  it("shows the day of an event once", () => {
    expect(details({})).toMatch(/^7 .+ 1405 \u00b7 09:00 .+ 10:00$/);
    expect(details({ endOn: "2026-12-29" })).toMatch(
      /^7 .+ 1405 09:00 .+ 8 .+ 1405 10:00$/,
    );
  });

  it("shows the due date of a task", () => {
    const source = { type: "task", id: "2", title: "x" } as const;
    expect(details({ source })).toMatch(
      new RegExp(`^${messages.reminders.taskDue}: 7 .+ 1405$`),
    );
  });
});
