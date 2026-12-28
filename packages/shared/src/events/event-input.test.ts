import { describe, expect, it } from "vitest";
import messages from "../messages/fa.json";
import {
  moveStart,
  newEventInput,
  readEvent,
  type EventInput,
} from "./event-input";

const day = "2026-12-28";
const input = (overrides: Partial<EventInput> = {}): EventInput => ({
  ...newEventInput(day),
  title: "Trip",
  ...overrides,
});

describe("moveStart", () => {
  it("keeps the length of the event", () => {
    const moved = moveStart(input({ endOn: "2026-12-30" }), "2027-01-10");
    expect(moved).toMatchObject({ startOn: "2027-01-10", endOn: "2027-01-12" });
  });

  it("leaves an end that was before the start", () => {
    const moved = moveStart(input({ endOn: "2026-12-20" }), "2026-12-19");
    expect(moved).toMatchObject({ startOn: "2026-12-19", endOn: "2026-12-20" });
  });
});

describe("readEvent", () => {
  it("sends an all-day event without the times and reminders of a timed one", () => {
    const { body } = readEvent(
      input({ allDayReminders: [-540], timedReminders: [10] }),
    );
    expect(body).toEqual({
      title: "Trip",
      description: "",
      startOn: day,
      endOn: day,
      time: null,
      recurrence: null,
      reminders: [-540],
    });
  });

  it("sends a timed event in the zone of the user", () => {
    const { body } = readEvent(
      input({ allDay: false, allDayReminders: [-540], timedReminders: [10] }),
    );
    expect(body).toMatchObject({
      time: { start: "09:00", end: "10:00", zone: "Asia/Tehran" },
      reminders: [10],
    });
  });

  it("sends the rule of a repeated event", () => {
    const rule = {
      frequency: "monthly",
      interval: 2,
      calendar: "jalali",
      until: day,
    } as const;
    expect(readEvent(input({ repeat: rule })).body?.recurrence).toEqual(rule);
  });

  it("needs a title", () => {
    const { errors, body } = readEvent(input({ title: "  " }));
    expect(errors).toEqual({ title: messages.errors.required });
    expect(body).toBeUndefined();
  });

  it("compares the times only for a timed event on one day", () => {
    const times = { startTime: "22:00", endTime: "01:00" };
    const wrong = { end: messages.events.endBeforeStart };
    expect(readEvent(input(times)).errors).toEqual({});
    expect(readEvent(input({ ...times, allDay: false })).errors).toEqual(wrong);
    expect(
      readEvent(input({ ...times, allDay: false, endOn: "2026-12-29" })).errors,
    ).toEqual({});
    expect(readEvent(input({ endOn: "2026-12-27" })).errors).toEqual(wrong);
  });

  it("checks the last date only when the event repeats", () => {
    const repeat = { ...input().repeat, until: "2026-12-27" };
    expect(readEvent(input({ repeat })).errors).toEqual({});
    expect(
      readEvent(input({ repeat: { ...repeat, frequency: "daily" } })).errors,
    ).toEqual({ until: messages.events.untilBeforeStart });
  });
});
