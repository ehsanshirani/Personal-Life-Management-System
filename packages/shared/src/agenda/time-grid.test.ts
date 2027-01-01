import { describe, expect, it } from "vitest";
import type { Occurrence, PersonalEvent } from "../events/types";
import type { AgendaItem } from "./agenda";
import { buildDayGrid, hourAt, visibleHours } from "./time-grid";

const DAY = "2026-12-29";
const BEFORE = "2026-12-28";
const AFTER = "2026-12-30";

function event(
  id: string,
  startTime: string | null,
  endTime: string | null,
  dates: Partial<Pick<Occurrence, "startOn" | "endOn">> = {},
): AgendaItem {
  const days = { startOn: DAY, endOn: DAY, ...dates };
  const personalEvent: PersonalEvent = {
    id,
    title: id,
    description: "",
    ...days,
    time: null,
    recurrence: null,
    reminders: [],
  };
  return {
    kind: "event",
    key: id,
    date: DAY,
    event: personalEvent,
    occurrence: { eventId: id, startTime, endTime, ...days },
  };
}

/** Each block as: id, start, end, lane of lanes. */
const layout = (...items: AgendaItem[]) =>
  buildDayGrid(items).blocks.map(
    ({ item, start, end, lane, lanes }) =>
      `${item.key} ${start}-${end} ${lane}/${lanes}`,
  );

describe("lanes", () => {
  it("gives touching events the whole width", () => {
    expect(
      layout(event("a", "09:00", "10:00"), event("b", "10:00", "11:00")),
    ).toEqual(["a 540-600 0/1", "b 600-660 0/1"]);
  });

  it("puts overlapping events side by side", () => {
    expect(
      layout(event("a", "09:00", "10:00"), event("b", "09:59", "11:00")),
    ).toEqual(["a 540-600 0/2", "b 599-660 1/2"]);
  });

  it("uses a free lane again in a chain of overlaps", () => {
    expect(
      layout(
        event("a", "09:00", "10:00"),
        event("b", "09:30", "11:00"),
        event("c", "10:00", "12:00"),
        event("d", "12:00", "13:00"),
      ),
    ).toEqual([
      "a 540-600 0/2",
      "b 570-660 1/2",
      "c 600-720 0/2",
      "d 720-780 0/1",
    ]);
  });

  it("puts the longer one first and keeps the order of equal ones", () => {
    expect(
      layout(
        event("short", "09:00", "10:00"),
        event("first", "09:00", "11:00"),
        event("second", "09:00", "11:00"),
      ),
    ).toEqual(["first 540-660 0/3", "second 540-660 1/3", "short 540-600 2/3"]);
  });

  it("never draws two events of the same time in one lane", () => {
    const pad = (value: number) => String(value).padStart(2, "0");
    const items = Array.from({ length: 60 }, (_, index) => {
      const start = (index * 7) % 20;
      return event(
        `${index}`,
        `${pad(start)}:${pad((index * 13) % 60)}`,
        `${pad(start + 1 + (index % 3))}:30`,
      );
    });
    const { blocks } = buildDayGrid(items);
    expect(blocks).toHaveLength(60);
    for (const a of blocks) {
      expect(a.lane).toBeLessThan(a.lanes);
      for (const b of blocks) {
        if (a === b || a.end <= b.start || b.end <= a.start) continue;
        expect(a.lane).not.toBe(b.lane);
        expect(a.lanes).toBe(b.lanes);
      }
    }
  });
});

describe("short events", () => {
  it("are long enough to be seen, and do not cover the next one", () => {
    expect(
      layout(event("a", "09:00", "09:00"), event("b", "09:10", "10:00")),
    ).toEqual(["a 540-570 0/2", "b 550-600 1/2"]);
  });

  it("stay inside the day", () => {
    expect(layout(event("a", "23:55", "23:55"))).toEqual(["a 1410-1440 0/1"]);
  });
});

describe("events over midnight", () => {
  it("go to the end of the first day and start the next one", () => {
    expect(layout(event("a", "23:00", "01:30", { endOn: AFTER }))).toEqual([
      "a 1380-1440 0/1",
    ]);
    expect(layout(event("a", "23:00", "01:30", { startOn: BEFORE }))).toEqual([
      "a 0-90 0/1",
    ]);
  });

  it("reach the end of the day when they end at 00:00", () => {
    expect(layout(event("a", "22:00", "00:00", { endOn: AFTER }))).toEqual([
      "a 1320-1440 0/1",
    ]);
  });

  it("are not among the hours on a day that they fill", () => {
    const { untimed, blocks } = buildDayGrid([
      event("a", "22:00", "08:00", { startOn: BEFORE, endOn: AFTER }),
    ]);
    expect(untimed.map(({ key }) => key)).toEqual(["a"]);
    expect(blocks).toEqual([]);
  });
});

describe("visibleHours", () => {
  const hoursOf = (...items: AgendaItem[]) =>
    visibleHours(buildDayGrid(items).blocks);

  it("are the usual ones unless an event needs more", () => {
    expect(hoursOf()).toEqual({ from: 7, to: 22 });
    expect(hoursOf(event("a", null, null))).toEqual({ from: 7, to: 22 });
    expect(hoursOf(event("a", "07:00", "22:00"))).toEqual({ from: 7, to: 22 });
    expect(
      hoursOf(event("a", "05:45", "06:30"), event("b", "22:00", "22:15")),
    ).toEqual({ from: 5, to: 23 });
  });
});

describe("hourAt", () => {
  it("is the hour that was clicked, also at the edges", () => {
    const hours = { from: 7, to: 24 };
    expect(hourAt(0, hours)).toBe(7);
    expect(hourAt(1.5 / 17, hours)).toBe(8);
    expect(hourAt(-0.001, hours)).toBe(7);
    expect(hourAt(1, hours)).toBe(23);
  });
});
