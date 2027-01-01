---
name: update-holidays
description: Add the newly published official Iranian calendar to the holiday and lunar data. Use once a year, or when a lunar month or a holiday changed.
---

# Update the holidays

The data is in `packages/shared/src/calendar/occasions/iran.ts`. Read [ADR 0018](../../../docs/decisions/0018-holidays.md) first.

1. Find the official calendar of the new year from the Calendar Center of the Institute of Geophysics, University of Tehran. Never fill in dates from memory. Compare them with a second source.
2. Add the lengths of its lunar months to `lengths`. Each is 29 or 30.
3. Move `publishedUntil` to the last day of that year.
4. Compare the official holidays with the list in `occasions.test.ts`. A holiday that is new or removed by law changes all shown years, so its rule needs a first or last year.
5. Raise `version`, and update `updatedOn` and `sources`.
6. Run `npm run test --workspace @plms/shared`, and compare some holidays in `/calendar/year` with the official calendar.
7. Update the date in `TODO.md` under "Every year".
