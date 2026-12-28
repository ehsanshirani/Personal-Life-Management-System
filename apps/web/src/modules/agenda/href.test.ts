import { describe, expect, it } from "vitest";
import { AGENDA_KINDS } from "@plms/shared/agenda/agenda";
import { agendaHref, calendarHref, parseKinds } from "./href";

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

describe("links", () => {
  it("are plain without a choice", () => {
    expect(calendarHref({ kinds: all })).toBe("/calendar");
    expect(agendaHref(all)).toBe("/calendar/agenda");
  });

  it("keep the chosen kinds and the place", () => {
    const read = (href: string) =>
      Object.fromEntries(new URL(href, "http://localhost").searchParams);
    expect(
      read(
        calendarHref({
          kinds: ["event"],
          system: "gregorian",
          month: { year: 2026, month: 3 },
        }),
      ),
    ).toEqual({ system: "gregorian", month: "2026-03", kinds: "event" });
    expect(read(agendaHref([], "2026-12-29"))).toEqual({
      from: "2026-12-29",
      kinds: "",
    });
  });
});
