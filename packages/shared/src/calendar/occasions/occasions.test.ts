import { describe, expect, it } from "vitest";
import { addDays } from "../calendar-system";
import { daysInMonth, fromIsoDate, toIsoDate } from "../jalali";
import { IRAN } from "./iran";
import { formatOccasion, occasionsOn } from "./occasions";

/** The holidays of a Jalali year, each month as a list of its days. */
function holidaysOf(year: number): Record<number, number[]> {
  const days: Record<number, number[]> = {};
  const last = toIsoDate({
    year,
    month: 12,
    day: daysInMonth({ year, month: 12 }),
  });
  for (
    let date = toIsoDate({ year, month: 1, day: 1 });
    date <= last;
    date = addDays(date, 1)
  ) {
    if (!occasionsOn(date).some(({ holiday }) => holiday)) continue;
    const { month, day } = fromIsoDate(date);
    (days[month] ??= []).push(day);
  }
  return days;
}

const idsOn = (year: number, month: number, day: number) =>
  occasionsOn(toIsoDate({ year, month, day })).map(({ id }) => id);

describe("occasionsOn", () => {
  it("has the published holidays of 1402", () => {
    expect(holidaysOf(1402)).toEqual({
      1: [1, 2, 3, 4, 12, 13, 23],
      2: [2, 3, 26],
      3: [14, 15],
      4: [8, 16],
      5: [5, 6],
      6: [15, 23, 25],
      7: [2, 11],
      9: [26],
      11: [5, 19, 22],
      12: [6, 29],
    });
  });

  it("has the published holidays of 1403, a leap year", () => {
    expect(holidaysOf(1403)).toEqual({
      1: [1, 2, 3, 4, 12, 13, 22, 23],
      2: [15],
      3: [14, 15, 28],
      4: [5, 25, 26],
      6: [4, 12, 14, 22, 31],
      9: [15],
      10: [25],
      11: [9, 22, 26],
      12: [29, 30],
    });
  });

  it("has the published holidays of 1404", () => {
    expect(holidaysOf(1404)).toEqual({
      1: [1, 2, 3, 4, 11, 12, 13],
      2: [4],
      3: [14, 15, 16, 24],
      4: [14, 15],
      5: [23, 31],
      6: [2, 10, 19],
      9: [3],
      10: [13, 27],
      11: [15, 22],
      12: [20, 29],
    });
  });

  it("has the published holidays of 1405", () => {
    expect(holidaysOf(1405)).toEqual({
      1: [1, 2, 3, 4, 12, 13, 25],
      3: [6, 14, 15],
      4: [3, 4],
      5: [13, 21, 22, 30],
      6: [8],
      8: [22],
      10: [2, 16],
      11: [4, 22],
      12: [9, 19, 20, 29],
    });
  });

  it("has the published holidays of 1406", () => {
    expect(holidaysOf(1406)).toEqual({
      1: [1, 2, 3, 4, 12, 13, 14],
      2: [27],
      3: [4, 14, 15, 24, 25],
      5: [3, 11, 12, 20, 29],
      8: [11],
      9: [21],
      10: [5, 23],
      11: [22, 28],
      12: [8, 9, 29],
    });
  });

  it("takes the last day of Safar, which has 29 or 30 days", () => {
    expect(idsOn(1403, 6, 14)).toEqual(["rezaMartyrdom"]); // 30 Safar
    expect(idsOn(1405, 5, 22)).toEqual(["rezaMartyrdom"]); // 29 Safar
    expect(idsOn(1405, 5, 23)).toEqual([]);
  });

  it("can have two occasions on a day", () => {
    expect(idsOn(1405, 1, 1)).toEqual(["nowruz", "fitr"]);
    expect(idsOn(1405, 3, 14)).toEqual(["khomeiniPassing", "ghadir"]);
  });

  it("has national days that are not holidays", () => {
    const [yalda] = occasionsOn(toIsoDate({ year: 1405, month: 9, day: 30 }));
    expect(yalda).toMatchObject({ id: "yalda", holiday: false });
    expect(idsOn(1405, 9, 9)).toEqual(["mothersDay"]);
  });

  it("marks only computed lunar occasions as an estimate", () => {
    const occasions = Array.from({ length: 366 }, (_, day) =>
      occasionsOn(addDays("2029-03-21", day)),
    ).flat();
    expect(
      occasions.filter(({ estimated }) => estimated).map(({ id }) => id),
    ).toEqual(expect.arrayContaining(["fitr", "ashura", "rezaMartyrdom"]));
    const solarIds = IRAN.solar.map(({ id }) => id);
    for (const { id, estimated } of occasions) {
      expect(estimated).toBe(!solarIds.includes(id));
    }
    expect(occasionsOn("2026-06-25")[0].estimated).toBe(false);
  });

  it("has every lunar holiday in each of the next years", () => {
    for (let year = 1407; year <= 1420; year += 1) {
      const count = Object.values(holidaysOf(year)).flat().length;
      expect(count).toBeGreaterThanOrEqual(22);
      expect(count).toBeLessThanOrEqual(30);
    }
  });

  it("has nothing for years whose holidays were not checked", () => {
    expect(occasionsOn("2023-03-20")).toEqual([]);
    expect(occasionsOn("2023-03-21")).toHaveLength(1);
  });
});

describe("formatOccasion", () => {
  it("names a holiday in words", () => {
    const occasion = { id: "yalda", name: "Name", estimated: false } as const;
    expect(formatOccasion({ ...occasion, holiday: false })).toBe("Name");
    expect(formatOccasion({ ...occasion, holiday: true })).toMatch(
      /^Name \u00b7 \S+$/,
    );
  });
});
