import { describe, expect, it } from "vitest";
import { addDays, daysBetween } from "./calendar-system";
import { estimatedMonthStart, formatLunarDate, lunarDate } from "./lunar";
import { IRAN } from "./occasions/iran";

const { firstDay, publishedUntil, lengths } = IRAN.lunarMonths;

const parts = (date: string) => {
  const { year, month, day } = lunarDate(date);
  return `${year}-${month}-${day}`;
};

describe("lunarDate", () => {
  it("follows the published months", () => {
    // Observed months of 1443 and 1445 to 1447.
    expect(parts("2022-05-03")).toBe("1443-10-1");
    expect(parts("2023-07-19")).toBe("1445-1-1");
    expect(parts("2024-04-10")).toBe("1445-10-1");
    expect(parts("2025-03-02")).toBe("1446-9-1");
    expect(parts("2025-08-24")).toBe("1447-2-30");
    expect(parts("2026-03-21")).toBe("1447-10-1");
    // The first day of each Jalali month in the official calendar of 1406.
    expect(parts("2027-03-21")).toBe("1448-10-12");
    expect(parts("2027-04-21")).toBe("1448-11-14");
    expect(parts("2027-05-22")).toBe("1448-12-15");
    expect(parts("2027-06-22")).toBe("1449-1-17");
    expect(parts("2027-07-23")).toBe("1449-2-18");
    expect(parts("2027-08-23")).toBe("1449-3-20");
    expect(parts("2027-09-23")).toBe("1449-4-22");
    expect(parts("2027-10-23")).toBe("1449-5-22");
    expect(parts("2027-11-22")).toBe("1449-6-23");
    expect(parts("2027-12-22")).toBe("1449-7-23");
    expect(parts("2028-01-21")).toBe("1449-8-23");
    expect(parts("2028-02-20")).toBe("1449-9-24");
  });

  it("marks what no calendar was published for as an estimate", () => {
    expect(lunarDate(firstDay).estimated).toBe(false);
    expect(lunarDate(addDays(firstDay, -1)).estimated).toBe(true);
    expect(lunarDate(publishedUntil).estimated).toBe(false);
    expect(lunarDate(addDays(publishedUntil, 1)).estimated).toBe(true);
  });

  it("has months of 29 or 30 days, without a gap, in every year", () => {
    let previous = lunarDate("1921-03-21");
    for (
      let date = "1921-03-22";
      date <= "2121-03-20";
      date = addDays(date, 1)
    ) {
      const current = lunarDate(date);
      if (current.day === 1) {
        expect([29, 30]).toContain(previous.day);
        expect(current.month).toBe((previous.month % 12) + 1);
        expect(current.year).toBe(
          previous.year + (current.month === 1 ? 1 : 0),
        );
      } else {
        expect(current.day).toBe(previous.day + 1);
      }
      previous = current;
    }
  });

  it("estimates the published months to within a day", () => {
    let start = daysBetween("1970-01-01", firstDay);
    const errors = lengths.flat().map((length, index) => {
      const error = estimatedMonthStart(index) - start;
      start += length;
      return error;
    });
    expect(errors.every((error) => Math.abs(error) <= 1)).toBe(true);
    const exact = errors.filter((error) => error === 0).length;
    expect(exact / errors.length).toBeGreaterThan(0.85);
  });
});

describe("formatLunarDate", () => {
  it("says when the date is an estimate", () => {
    // 13 Rajab 1448, and a day after the last published calendar.
    expect(formatLunarDate("2026-12-23")).toMatch(
      /^\u06f1\u06f3 \S+ \u06f1\u06f4\u06f4\u06f8$/,
    );
    expect(formatLunarDate("2030-01-01")).toMatch(/ \(\S+\)$/);
  });
});
