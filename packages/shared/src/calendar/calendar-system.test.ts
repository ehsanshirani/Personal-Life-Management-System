import { describe, expect, it } from "vitest";
import {
  addDays,
  CALENDAR_SYSTEMS,
  daysBetween,
  fromIsoDate,
  monthGrid,
  parseIsoDate,
  parseMonthKey,
  weekdayOf,
} from "./calendar-system";

describe("monthGrid", () => {
  it("covers Dey 1405 with whole weeks", () => {
    // 1 Dey is Tuesday 22 December 2026 and 30 Dey is 20 January 2027.
    const grid = monthGrid({ year: 1405, month: 10 }, "jalali");
    expect(grid[0]).toBe("2026-12-19");
    expect(grid.at(-1)).toBe("2027-01-22");
  });

  it("covers December 2026 with whole weeks", () => {
    const grid = monthGrid({ year: 2026, month: 12 }, "gregorian");
    expect(grid[0]).toBe("2026-11-28");
    expect(grid.at(-1)).toBe("2027-01-01");
  });

  it("has whole weeks with every day of the month for the next ten years", () => {
    for (const system of CALENDAR_SYSTEMS) {
      const firstYear = system === "jalali" ? 1405 : 2026;
      let previousLastDay: string | undefined;
      for (let index = 0; index < 11 * 12; index++) {
        const month = {
          year: firstYear + Math.floor(index / 12),
          month: (index % 12) + 1,
        };
        const grid = monthGrid(month, system);
        expect(grid.length % 7).toBe(0);
        expect(weekdayOf(grid[0])).toBe(0);

        const days = grid.filter((date) => {
          const parts = fromIsoDate(date, system);
          return parts.year === month.year && parts.month === month.month;
        });
        expect(fromIsoDate(days[0], system).day).toBe(1);
        // The months follow each other without a gap or an overlap.
        if (previousLastDay) expect(days[0]).toBe(addDays(previousLastDay, 1));
        previousLastDay = days.at(-1);
      }
    }
  });
});

describe("dates", () => {
  it("knows the weekday", () => {
    expect(weekdayOf("2026-12-26")).toBe(0);
    expect(weekdayOf("2027-01-01")).toBe(6);
  });

  it("counts days over a year", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(daysBetween("2026-12-28", "2027-01-02")).toBe(5);
  });
});

describe("parseIsoDate", () => {
  it("accepts only real days of supported years", () => {
    expect(parseIsoDate("2028-02-29")).toBe("2028-02-29");
    for (const value of [
      undefined,
      "",
      "2026-02-30",
      "2026-13-01",
      "0001-01-01",
      "2026-1-1",
    ]) {
      expect(parseIsoDate(value)).toBeNull();
    }
  });
});

describe("parseMonthKey", () => {
  it("reads months of the chosen calendar only", () => {
    expect(parseMonthKey("2026-12", "gregorian")).toEqual({
      year: 2026,
      month: 12,
    });
    expect(parseMonthKey("1405-10", "jalali")).toEqual({
      year: 1405,
      month: 10,
    });
    expect(parseMonthKey("2026-12", "jalali")).toBeNull();
    expect(parseMonthKey("1405-10", "gregorian")).toBeNull();
    expect(parseMonthKey("2026-13", "gregorian")).toBeNull();
    expect(parseMonthKey(undefined, "gregorian")).toBeNull();
  });
});
