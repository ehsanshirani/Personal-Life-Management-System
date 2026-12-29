# ADR 0005: Calendar and events

- Status: Accepted
- Date: 2026-12-28

## Context

Events can be all-day or timed, can last several days, and can repeat. The product must show them in the Jalali and Gregorian calendars, keep all-day events on their date in every time zone, and store a recurrence as a rule instead of future records.

## Decision

- Dates are stored as Gregorian dates in every module. A calendar is a way to show a date and to count months and years.
- A timed event stores the date and time that the clock shows, with an IANA time zone such as `Asia/Tehran`. A meeting at 09:00 stays at 09:00 when the rules of the zone change.
- An all-day event has no time and no zone, so nothing can move it to another day.
- A recurring event is one row with a frequency, an interval, a calendar, and an optional last date. The API computes the occurrences for the requested range.
- The rule stores its calendar, because "every month on day 1" means different days in the Jalali and Gregorian calendars. It has no effect on daily and weekly rules.
- When a month does not have the day, the occurrence is on the last day of that month. A birthday on 30 Esfand is on 29 Esfand in common years. Each occurrence is counted from the first one, so the day comes back in longer months.
- When clocks change, a time that happens twice means the first one, and a skipped time moves forward.
- `PUT` replaces the whole event, because its fields depend on each other.
- Calendar code (`apps/api/src/calendar`) does not know about events.

## Consequences

- Web and mobile get the same occurrences from the API and do not compute rules.
- Editing or deleting changes every occurrence. Changing one occurrence needs a table of exceptions.
- A weekly rule has one weekday. Two weekdays need two events until rules can hold several.
- The web app always uses `Asia/Tehran` until there are user settings. The API accepts any zone.
- Dates are limited to the years 1900 to 2199.
- Official holidays and the lunar calendar are not part of events. They are in [ADR 0018](0018-holidays.md).
