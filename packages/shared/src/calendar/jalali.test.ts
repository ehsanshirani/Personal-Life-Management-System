import { describe, expect, it } from "vitest";
import {
  daysInMonth,
  fromIsoDate,
  monthRange,
  parseMonthKey,
  shiftMonth,
  toIsoDate,
  today,
} from "./jalali";

describe("Jalali dates", () => {
  it("matches the platform calendar every day from 2020 to 2040", () => {
    const formatter = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
      timeZone: "UTC",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    const end = Date.UTC(2041, 0, 1);

    for (let time = Date.UTC(2020, 0, 1); time < end; time += 86_400_000) {
      const iso = new Date(time).toISOString().slice(0, 10);
      const parts = Object.fromEntries(
        formatter.formatToParts(time).map(({ type, value }) => [type, value]),
      );
      const jalali = fromIsoDate(iso);

      expect(jalali, iso).toEqual({
        year: Number(parts.year),
        month: Number(parts.month),
        day: Number(parts.day),
      });
      expect(toIsoDate(jalali)).toBe(iso);
    }
  });

  it("handles the last month of leap and common years", () => {
    expect(daysInMonth({ year: 1403, month: 12 })).toBe(30);
    expect(daysInMonth({ year: 1404, month: 12 })).toBe(29);
    expect(monthRange({ year: 1403, month: 12 })).toEqual({
      from: "2025-02-19",
      to: "2025-03-20",
    });
  });

  it("moves across years", () => {
    expect(shiftMonth({ year: 1405, month: 1 }, -1)).toEqual({
      year: 1404,
      month: 12,
    });
    expect(shiftMonth({ year: 1405, month: 12 }, 1)).toEqual({
      year: 1406,
      month: 1,
    });
  });

  it("parses month keys strictly", () => {
    expect(parseMonthKey("1405-10")).toEqual({ year: 1405, month: 10 });
    for (const key of [undefined, "", "1405-13", "1405-00", "2026-01", "x"]) {
      expect(parseMonthKey(key)).toBeNull();
    }
  });

  it("uses the date in Tehran", () => {
    expect(today(new Date("2026-12-25T20:29:00Z"))).toBe("2026-12-25");
    expect(today(new Date("2026-12-25T20:31:00Z"))).toBe("2026-12-26");
  });
});
