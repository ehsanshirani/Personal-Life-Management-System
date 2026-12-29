import type messages from "../../messages/fa.json";

export type OccasionId = keyof typeof messages.occasions.names;

interface OccasionRule {
  id: OccasionId;
  month: number;
  day: number | "last";
  holiday: boolean;
}

const holiday = (id: OccasionId, month: number, day: number | "last") => ({
  id,
  month,
  day,
  holiday: true,
});

const nationalDay = (id: OccasionId, month: number, day: number) => ({
  id,
  month,
  day,
  holiday: false,
});

/**
 * The occasions of Iran and the months of its lunar calendar. How to update it
 * each year is in docs/decisions/0018-holidays.md.
 */
export const IRAN = {
  region: "IR",
  version: 1,
  updatedOn: "2026-12-29",
  sources: [
    {
      title:
        "Official calendar of 1406, Calendar Center of the Institute of Geophysics, University of Tehran",
      url: "https://www.asriran.com/media/20aef61bZDoyNjM4MDcyLnBkZnxmOjI2MzgwNzIucGRmfGZ1aToyNTE0NjYxfGw6ZmF8djox.pdf",
    },
    {
      title: "Month starts of the calendar center until 1447/10, CC0",
      url: "https://github.com/roozbehp/qamari",
    },
    {
      title: "Month grids and holidays of 1403 to 1406",
      url: "https://www.bahesab.ir/time/1405/",
    },
  ],

  /** The list of holidays changes by law. Earlier years were not checked. */
  occasionsFrom: "2023-03-21",

  /** Lengths of the months from 1 Muharram of the first year, one row a year. */
  lunarMonths: {
    firstYear: 1430,
    firstDay: "2008-12-29",
    /** The last day of the newest published calendar. */
    publishedUntil: "2028-03-19",
    lengths: [
      [30, 30, 29, 29, 30, 29, 30, 29, 29, 30, 30, 29],
      [30, 30, 29, 30, 29, 30, 29, 30, 29, 29, 30, 29],
      [30, 30, 29, 30, 30, 30, 29, 30, 29, 29, 30, 29],
      [29, 30, 29, 30, 30, 30, 29, 30, 29, 30, 29, 30],
      [29, 29, 30, 29, 30, 30, 29, 30, 30, 29, 30, 29],
      [29, 30, 29, 30, 29, 30, 29, 30, 30, 30, 29, 30],
      [29, 30, 29, 29, 30, 29, 30, 29, 30, 29, 30, 30],
      [29, 30, 30, 29, 30, 29, 29, 30, 29, 29, 30, 30],
      [29, 30, 30, 30, 29, 30, 29, 29, 30, 29, 29, 30],
      [29, 30, 30, 30, 30, 29, 30, 29, 29, 30, 29, 29],
      [30, 29, 30, 30, 30, 29, 30, 30, 29, 29, 30, 29],
      [29, 30, 29, 30, 30, 29, 30, 30, 29, 30, 29, 30],
      [29, 29, 30, 29, 30, 29, 30, 30, 29, 30, 30, 29],
      [29, 30, 30, 29, 29, 30, 29, 30, 30, 29, 30, 29],
      [30, 30, 29, 30, 29, 29, 30, 29, 30, 29, 30, 29],
      [30, 30, 30, 29, 30, 29, 29, 30, 29, 30, 29, 29],
      [30, 30, 30, 29, 30, 30, 29, 30, 29, 29, 29, 30],
      [29, 30, 30, 29, 30, 30, 30, 29, 30, 29, 29, 29],
      [30, 29, 30, 29, 30, 30, 30, 29, 30, 29, 30, 29],
      // Until Ramadan: the calendar of 1406 ends within Shawwal 1449.
      [30, 29, 29, 30, 29, 30, 30, 29, 30],
    ],
  },

  /** By the month and day of the Jalali calendar. */
  solar: [
    holiday("nowruz", 1, 1),
    holiday("nowruz", 1, 2),
    holiday("nowruz", 1, 3),
    holiday("nowruz", 1, 4),
    holiday("islamicRepublicDay", 1, 12),
    holiday("natureDay", 1, 13),
    holiday("khomeiniPassing", 3, 14),
    holiday("khordadUprising", 3, 15),
    holiday("revolutionDay", 11, 22),
    holiday("oilNationalization", 12, 29),
    // The law of 1359 covers 29 Esfand to 4 Farvardin, so also a leap day.
    holiday("leapDay", 12, 30),
    nationalDay("persianGulfDay", 2, 10),
    nationalDay("teachersDay", 2, 12),
    nationalDay("ferdowsiDay", 2, 25),
    nationalDay("hafezDay", 7, 20),
    nationalDay("studentsDay", 9, 16),
    nationalDay("yalda", 9, 30),
  ] as OccasionRule[],

  /** By the month and day of the lunar calendar. */
  lunar: [
    holiday("tasua", 1, 9),
    holiday("ashura", 1, 10),
    holiday("arbaeen", 2, 20),
    holiday("prophetPassing", 2, 28),
    holiday("rezaMartyrdom", 2, "last"),
    holiday("askariMartyrdom", 3, 8),
    holiday("prophetBirthday", 3, 17),
    holiday("fatimaMartyrdom", 6, 3),
    holiday("aliBirthday", 7, 13),
    holiday("mabath", 7, 27),
    holiday("mahdiBirthday", 8, 15),
    holiday("aliMartyrdom", 9, 21),
    holiday("fitr", 10, 1),
    holiday("fitrSecondDay", 10, 2),
    holiday("sadiqMartyrdom", 10, 25),
    holiday("adha", 12, 10),
    holiday("ghadir", 12, 18),
    nationalDay("mothersDay", 6, 20),
  ] as OccasionRule[],
};
