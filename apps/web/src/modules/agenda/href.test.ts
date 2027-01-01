import { describe, expect, it } from "vitest";
import { AGENDA_KINDS } from "@plms/shared/agenda/agenda";
import {
  agendaHref,
  calendarHref,
  parseKinds,
  parseYear,
  VIEW_HREFS,
  weekHref,
  yearHref,
} from "./href";

const all = [...AGENDA_KINDS];

describe("parseKinds", () => {
  it("shows every kind unless some are chosen", () => {
    expect(parseKinds(undefined)).toEqual(all);
    expect(parseKinds("task,event")).toEqual(["event", "task"]);
    expect(parseKinds("")).toEqual([]);
  });

  it("ignores names that do not exist", () => {
    expect(parseKinds("payment,gift")).toEqual(["payment"]);
    expect(parseKinds("gift")).toEqual(all);
  });
});

describe("parseYear", () => {
  it("reads four digits, also of a year that is not supported", () => {
    expect(parseYear("1405")).toBe(1405);
    expect(parseYear("0001")).toBe(1);
    for (const value of [undefined, "", "abc", "140", "14050", "-140"]) {
      expect(parseYear(value)).toBeNull();
    }
  });
});

describe("links", () => {
  const read = (href: string) =>
    Object.fromEntries(new URL(href, "http://localhost").searchParams);

  it("are plain without a choice", () => {
    expect(calendarHref({ kinds: all })).toBe("/calendar");
    expect(weekHref({ kinds: all })).toBe("/calendar/week");
    expect(yearHref({ kinds: all })).toBe("/calendar/year");
    expect(agendaHref({ kinds: all })).toBe("/calendar/agenda");
  });

  it("keep the chosen kinds and the place", () => {
    expect(
      read(
        calendarHref({
          kinds: ["event"],
          system: "gregorian",
          month: { year: 2026, month: 3 },
        }),
      ),
    ).toEqual({ system: "gregorian", month: "2026-03", kinds: "event" });
    expect(read(agendaHref({ kinds: [], day: "2026-12-29" }))).toEqual({
      from: "2026-12-29",
      kinds: "",
    });
    expect(read(yearHref({ kinds: all, year: 1404 }))).toEqual({
      year: "1404",
    });
  });

  it("keep the calendar and the day in every view", () => {
    for (const [view, href] of Object.entries(VIEW_HREFS)) {
      const choices = { kinds: all, system: "gregorian" as const };
      expect(read(href({ ...choices, day: "2026-12-29" }))).toEqual({
        system: "gregorian",
        [view === "agenda" ? "from" : "day"]: "2026-12-29",
      });
    }
  });
});
