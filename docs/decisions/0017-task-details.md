# ADR 0017: Tags, checklists, and repeating tasks

- Status: Accepted
- Date: 2026-12-29

## Context

Tasks need grouping, small steps, and repetition. A repeating task is not like a repeating event: it must be done, it can be late, and what was done must stay in the history. The server does not know the date where the user is.

## Decision

- Tags follow the rules of notes ([ADR 0013](0013-notes.md)). `GET /tasks/tags` counts only open tasks.
- A checklist is part of its task: up to 50 lines of text, each done or not. It is read and saved as a whole. It does not change the status of the task.
- A task repeats by the same rules as an event ([ADR 0005](0005-calendar-and-events.md)) and needs a due date. Only the next task exists, not all of them.
- Closing a repeating task passes the rule on. In one database transaction, the closed task loses its rule, and a new open task gets it, with the next due date. The text, priority, tags, and reminders are the same, the start date moves by the same distance, and the checklist is not ticked. After the last date of the rule there is no new task.
- Canceling skips one task and creates the next one, like finishing. A rule must not disappear without a word because of one skipped week. To stop it, the user chooses no repetition or deletes the task.
- The next due date is after the old one and not before today, so missed dates are skipped and no pile of overdue tasks appears. The client sends `today` with the change. Without it, the API uses the date in UTC, which is at most a day off.
- The row is locked, and only a task that was open creates the next one. Double clicks, two devices, and retries therefore create one.
- The rule counts from its first due date, which every next task keeps (`rule_start_on`). A monthly task on the 30th is due on 29 Esfand and then on 30 Farvardin. A new due date or other steps start the rule again.

## Consequences

- Moving the due date of a repeating task moves the ones after it.
- Reopening a finished task brings back no rule. The next task already exists and stays.
- When two devices change the same checklist, the last change wins.
