# ADR 0018: Holidays, occasions, and the lunar date

- Status: Accepted
- Date: 2026-12-29

## Context

The calendar must show the official holidays of Iran and the lunar date. More than half of the holidays follow the lunar calendar. Iran has its own: the Calendar Center of the Institute of Geophysics, University of Tehran, sets it, and it differs by a day from Umm al-Qura and from arithmetic calendars in many months. It is published only one year ahead, near the end of the year before.

## Decision

- The data is static and in the shared package, so the web and mobile apps show the same and no request is needed. `packages/shared/src/calendar/occasions/iran.ts` has the region, a version, the date of the last update, the sources, the rules of the occasions, and the lengths of the published lunar months.
- An occasion is a rule: a month and a day of the Jalali or the lunar calendar. One rule says "the last day of Safar", because that month has 29 or 30 days. 30 Esfand is a holiday, because the law of 1359 covers 29 Esfand to 4 Farvardin.
- The lunar months from Muharram 1430 to 29 Esfand 1406 are data. Until Shawwal 1447 they are from the `qamari` project (CC0), which corrects a month when the moon was seen on another day than planned. The months of 1406 are from the official calendar of that year. Those between are from published month grids and lists of holidays.
- Every other month is an estimate: it begins on the day after the first sunset in Tehran at which the moon is at least 18 hours old. For the 237 published months this is right for 9 of 10, and never wrong by more than a day. The best arithmetic calendar was right for 6 of 10.
- An estimate is always marked: the lunar date as approximate, and an occasion with a note that it can move by a day.
- The calculation is plain TypeScript. `Intl` is not used, because it has no calendar for Iran and the engine of the Android app may have no lunar calendar at all.
- Occasions are shown from 1402, the first year whose list was checked. Holidays change by law, so older years would show wrong ones.
- Apart from the holidays there are only a few national days. International days are left out.

## Consequences

- Once a year, when the next official calendar is published: add its lunar months to `lengths`, move `publishedUntil` to the last day of that year, compare the list of holidays in `occasions.test.ts`, and update `version`, `updatedOn`, and `sources`. Without this nothing breaks, but the dates stay estimates.
- The published calendar is itself a prediction. The beginning of Ramadan or Shawwal can still move by a day when the moon is not seen, and then the row of that year must be corrected.
- Extra days off that the government announces, such as for cold weather, are not in the data.
- A holiday that is new or removed changes all shown years. When that happens, a rule needs a first or last year.
- A day with a holiday but nothing else is in the month, not in the agenda, which lists what the user has to do.
