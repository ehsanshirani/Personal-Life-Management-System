# ADR 0014: Payments in the calendar and one agenda

- Status: Accepted
- Date: 2026-12-29

## Context

Events, tasks, and planned transactions each have a date, but they were seen in different places. The user wants one answer to "what is coming, and when?".

## Decision

- Events, tasks, and planned transactions stay separate. The agenda only puts them in one order, in the shared package, so the web and mobile apps show the same list. There is no merged entity in the database or in the API.
- `GET /finance/planned/due` returns every open due date in a range of at most one year, not only the next one. It is computed from the rule for each request, like the occurrences of an event. A due date that is recorded or skipped is left out.
- Inside a day, all-day events come first, then timed events by time, then payments, then tasks by priority. An event of several days is on each of its days.
- The month at `/calendar` and the list at `/calendar/agenda` show the same three kinds. The agenda has 30 days from a chosen day.
- When the agenda starts today, what is overdue comes first, in a section of its own. A plan is there once, with its oldest open due date, because due dates are settled in order.
- The visible kinds are in the URL (`kinds=event,task`), so a link or a reload keeps them.
- Each kind has its own shape and is also named in words, not only marked by color.
- The choice to hide amounts is kept only in the browser. It covers the calendar and the agenda. Until the browser has read it, amounts keep their place but are not visible, so a hidden amount never flashes on the screen.

## Consequences

- Items are only shown here. A payment is recorded or skipped on the page of planned transactions, and a task is completed on the page of tasks.
- Hiding amounts protects from someone who looks at the screen. The amounts are still sent to the browser.
- Without JavaScript the amounts stay invisible.
- The other finance pages do not follow the choice to hide amounts.
