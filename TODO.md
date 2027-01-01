# To do

What is done, what comes next, and what is known to be missing. Keep this file current: it is part of every change. Details of finished work are in [CHANGELOG.md](CHANGELOG.md).

## First use

Only the owner can do these:

- [ ] Set the email and password: `npm run user:set`
- [ ] Put the app on a server with a domain ([guide](docs/deployment.md)). Notifications on a phone and the mobile app outside the home network need it
- [ ] Copy the backups regularly to another computer
- [ ] Try the mobile app on a real phone. So far it was only used in the web preview

## Next: complete the mobile app

- [ ] Edit and delete tasks and events
- [ ] List, edit, and delete transactions
- [ ] Add, edit, skip, and delete planned transactions. Recording them is there
- [ ] Debts
- [ ] Search in all parts. Searching notes is there
- [ ] Notifications on the phone. First check in the Expo documentation whether this needs a development build instead of Expo Go

This changes [ADR 0008](docs/decisions/0008-mobile-app.md) and the section "Mobile app" of the README.

## After that

Product:

- [ ] Suggest the category of an expense from earlier ones, without AI
- [ ] A short text that sums up the coming days. The dashboard shows them as lists
- [ ] Settings for the time zone and the default calendar. Both are fixed today
- [ ] Change or skip one occurrence of a repeating event
- [ ] Several weekdays in one weekly rule
- [ ] Link a note to a transaction, task, or event
- [ ] Tags for events
- [ ] Excel and PDF export
- [ ] Quick capture: transfers, repetition, "in 2 hours", and time ranges
- [ ] On the phone: the month, week, and year, insights, budgets, reports, accounts, categories, and settings

Engineering:

- [ ] Run all checks on GitHub for each push. Today they run only by hand
- [ ] Extend a session while it is used. Now each device signs in again after 30 days, and its notifications stop until then
- [ ] An encrypted copy of the backup outside the server
- [ ] Declare `pg` in `apps/web`, where the browser tests use it
- [ ] Browser tests for accessibility

Only when there is a real need:

- [ ] Attachments, which need storage for files and a limit on access
- [ ] Projects for tasks
- [ ] Entering data on the phone without a connection, which needs a way to resolve conflicts
- [ ] Occasions of other countries
- [ ] Several users with registration. The data already belongs to a user, but there is no way to sign up
- [ ] Connections to other services

## Every year

- [ ] Add the official calendar when it is published. The current data goes to 2028-03-19, the end of 1406, and later lunar dates are estimates. Steps: [ADR 0018](docs/decisions/0018-holidays.md)

## Known limits

Accepted for now. Each decision lists more under "Consequences".

- A notification is lost when the server stops at the moment of sending. The list in the app still shows the reminder.
- In Edge, notifications failed on the development computer, because its push service could not be reached. Firefox and Safari were not tried.
- In the week view on a wide screen, hiding amounts has no effect in the grid, which shows no amounts.
- One event shortly after midnight makes the week view start at 00:00.
- Quick capture reads "deposited to savings" as an expense.

## Done

| Area          | Done                                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Finance       | Accounts, categories, transactions, transfers, planned and recurring payments, budgets, monthly reports, debts and installments |
| Tasks         | Status, priority, dates, tags, checklists, repetition                                                                           |
| Calendar      | Month, week, year, and agenda; Jalali, Gregorian, and lunar dates; holidays; repeating events                                   |
| Reminders     | For events, tasks, and payments; in the app and as browser notifications                                                        |
| Notes, search | Notes with tags and pinning, one search in all parts                                                                            |
| Insights      | Expected balance, completed tasks by week                                                                                       |
| Input         | Quick add, quick capture from a Persian sentence                                                                                |
| Platforms     | Web app that can be installed; mobile app with the dashboard, quick capture, the agenda, tasks, notes, and recording of plans   |
| Data          | Export as JSON and CSV, restore, daily backup on the server                                                                     |
| Operation     | Sign-in with a limit on attempts, setup for a server with HTTPS, tests of the API and in the browser                            |
