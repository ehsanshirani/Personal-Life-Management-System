# ADR 0010: Planned transactions

- Status: Accepted
- Date: 2026-12-29

## Context

Rent, installments, and salaries are known before they happen. They must be reminded in time and recorded with little work, but the money moves only when the user says so. The amount and the day often differ a little from the plan.

## Decision

- A planned transaction is kept apart from the recorded ones. It changes no balance and no summary.
- It happens once or repeats by the same rules as an event ([ADR 0005](0005-calendar-and-events.md)). Only the rule is stored, not its due dates.
- Nothing is recorded automatically. The user records a due date, with the real amount and day, or skips it.
- Due dates are settled in order. The plan stores the date up to which everything is settled, and the next due date is computed from it.
- A request names the due date that it settles. If that is not the next one, the API refuses it, so two devices cannot record the same rent twice. Sending the same transaction `id` again returns the stored transaction.
- Deleting the transaction of the latest settled due date opens that date again. Deleting an older one does not.
- An edit keeps what is settled. With another first date, the plan starts again from there.
- Deleting a plan keeps the transactions that were recorded from it. An account or a category that a plan uses cannot be deleted.
- Reminders come only for due dates that are not settled.

## Consequences

- When several due dates were missed, the user settles them one by one, from the oldest.
- A skipped due date cannot be opened again, except by giving the plan a new first date.
- The calendar page does not show planned transactions yet.
