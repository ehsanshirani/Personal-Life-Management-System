# ADR 0006: Reminders

- Status: Accepted
- Date: 2026-12-28

## Context

An event, a task, or a planned transaction can have several reminders. Events can repeat forever, and their date can change. The first version shows reminders inside the app only. Delivery through other channels comes later.

## Decision

- A reminder belongs to exactly one event, task, or planned transaction and is deleted with it.
- It stores only the number of minutes before the start. The API computes the time from the source, so moving an event or a task moves its reminders.
- All-day events, tasks, and planned transactions start at 00:00 where the user is. A negative number is a time later on the same day.
- Dismissing stores the moment up to which the user has seen the reminder. One value is enough for a recurring event, and the next occurrences still remind.
- Each reminder shows only its latest due time. A daily event that was missed for a week is one reminder, not seven.
- A due reminder stays for 30 days or until it is dismissed, or until the task is closed or the due date of the planned transaction is settled. The end of an event does not remove it.
- A reminder does not come for something that was already over when it was added.
- Clients send reminders together with their source. Reminders that stay in the list keep their dismissal.
- The web app asks the API every minute while the page is visible, and after each change.

## Consequences

- There is no scheduled job yet, so nothing arrives while the app is closed.
- Web Push or email needs a scheduled job and a record of each delivery to prevent duplicates. The job can use the same calculation, but it needs the time zone of the user to be stored.
- The API computes every reminder of the user on each request. This is fine for the data of one person.
