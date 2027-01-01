# ADR 0025: Week and year views

- Status: Accepted
- Date: 2027-01-01

## Context

The month and the agenda do not show which hours of a week are free, or how a whole year looks. Both new views must work on a phone and must not leave anything out.

## Decision

- The calendar has four views: `/calendar/year`, `/calendar`, `/calendar/week`, and `/calendar/agenda`. They share one header, and its links keep the day, the kinds, and the calendar system.
- The day is in the URL. Selecting a day in the month changes the URL without a request to the server, so a reload and the other views keep it. `month` can be there too and wins, because a day of another month can be selected without leaving the month.
- From 768px the week is a grid of hours. Smaller screens have the seven days under each other, with the same rows as the month view.
- The grid shows 07:00 to 22:00, and more when an event of that week needs it. The page scrolls, never the grid.
- Events that overlap share the width in equal lanes (`packages/shared/src/agenda/time-grid.ts`). An event shorter than 30 minutes is drawn as 30 minutes, also when lanes are chosen. An event that fills a whole day is in the row without hours.
- An event that ends at 00:00 is not on the day that begins then, in any view.
- Each day is one button behind its events. A click on it gives the new event that hour. The keyboard starts an all-day event, and the form can change that.
- In the year, each month is a card that leads to the month view. Days are links only from 640px, because on a phone they are too small to touch. The Tab key goes from month to month, without 365 more stops.
- The month, the week, and the year load every page of tasks. The API returns at most 200 at once.
- The year view has the years 1301 to 1498 and 1922 to 2120, of which every day can be in a URL. Another year shows a message.

## Consequences

- The grid has no line for the current time. It would need a clock in the browser.
- Many events at the same time become narrow. The list of the day in the month view shows them in full.
- Times and repetition rules in the rows of a list are in Jalali, also when the calendar is Gregorian, as before.
- The mobile app does not have these views yet.
