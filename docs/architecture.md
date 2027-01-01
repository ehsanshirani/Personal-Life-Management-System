# Architecture

How the system works today. Why it is this way is in the [decisions](decisions), and what is missing is in [TODO.md](../TODO.md).

## Parts

```text
Browser ──> apps/web (Next.js) ──┐
            /api/* is forwarded  ├──> apps/api (NestJS) ──> PostgreSQL
Phone ────> apps/mobile (Expo) ──┘         │
                                           └──> push services of the browsers

packages/shared: used by web and mobile, not by the API
```

- **`apps/api`** is the only place that decides: validation, access, calculations, and storage. One module for each domain.
- **`apps/web`** shows pages that the server renders, and sends changes to the API. It has no business logic and no database access.
- **`apps/mobile`** talks to the same API with a token. It covers quick entry and the daily overview.
- **`packages/shared`** holds what both apps need or could need: the Persian text, the Jalali and lunar calendars, amounts, the types of the API, the agenda, and quick capture. It is TypeScript source without a build step.

## Modules of the API

| Module      | Tables                                                                      | Decisions                                                                                                                                                                                                      |
| ----------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`      | `users`, `sessions`                                                         | [0007](decisions/0007-authentication.md)                                                                                                                                                                       |
| `finance`   | `accounts`, `categories`, `transactions`, `planned_transactions`, `budgets` | [0003](decisions/0003-money-and-transactions.md), [0010](decisions/0010-planned-transactions.md), [0011](decisions/0011-budgets.md), [0012](decisions/0012-monthly-report.md), [0016](decisions/0016-debts.md) |
| `tasks`     | `tasks`                                                                     | [0017](decisions/0017-task-details.md)                                                                                                                                                                         |
| `events`    | `events`                                                                    | [0005](decisions/0005-calendar-and-events.md)                                                                                                                                                                  |
| `reminders` | `reminders`                                                                 | [0006](decisions/0006-reminders.md)                                                                                                                                                                            |
| `push`      | `push_keys`, `push_subscriptions`, `push_deliveries`                        | [0022](decisions/0022-web-push.md)                                                                                                                                                                             |
| `notes`     | `notes`                                                                     | [0013](decisions/0013-notes.md)                                                                                                                                                                                |
| `insights`  | none, it reads the others                                                   | [0019](decisions/0019-insights.md)                                                                                                                                                                             |
| `search`    | none, it reads the others                                                   | [0020](decisions/0020-search.md)                                                                                                                                                                               |
| `export`    | none, it reads and restores the others                                      | [0015](decisions/0015-data-export.md), [0021](decisions/0021-restore.md)                                                                                                                                       |
| `calendar`  | none, it holds dates, time zones, and repetition rules                      | [0005](decisions/0005-calendar-and-events.md)                                                                                                                                                                  |

`health` only tells whether the API runs. All tables are in `apps/api/src/db/schema.ts`.

## What happens

**Reading a page.** A Server Component calls a function of `modules/<domain>/queries.ts`. It asks the API with the cookie of the user, and goes to `/login` when the session has ended.

**Saving a form.** The form chooses an id once, checks the input with the shared rules, and sends it to `/api/*`. Next.js forwards that to the API. The API checks everything again and stores it. Then the page is loaded anew. Sending the same form twice stores one entry, because the id is the same. A category has no such id, but its name is unique.

**Access.** A guard asks for a session on every route that is not marked `@Public()`. Every query is limited to the signed-in user with `@OwnerId()`. An id of someone else in the path answers 404.

**A reminder.** Its time is computed from the event, task, or planned transaction, and never stored. Once a minute the API looks for due reminders of each subscribed browser, claims each one in the database, and sends it. The claim prevents a second sending.

**A planned transaction or a debt.** A plan changes no balance until the user records it. A debt is an account of type `debt`, so that paying it is a transfer and not an expense.

**Quick capture.** `packages/shared/src/capture` reads the sentence with fixed rules and without AI, and fills in the usual form. Only the form stores something.

## Rules that hold everywhere

- Amounts are integers in the smallest unit: rials for `IRR`, cents for `USD` and `EUR`. The interface shows tomans.
- A date without a time is a Gregorian `YYYY-MM-DD` text with no time zone. Jalali exists only in the interface, in the CSV file, in repetition rules, and in the month boundaries of reports and the forecast.
- The apps use `Asia/Tehran`. The API takes the zone or today's date from the request.
- A repeating event or plan is one row with a rule, not many rows.
- All interface text is in `packages/shared/src/messages/fa.json`, the only file that may contain Persian.

## Tests

| Kind           | Where                                         | Command                |
| -------------- | --------------------------------------------- | ---------------------- |
| Units          | `*.spec.ts` in the API, `*.test.ts` elsewhere | `npm test`             |
| API + database | `apps/api/test/*.e2e-spec.ts`                 | `npm test`             |
| Browser        | `apps/web/e2e/*.spec.ts`                      | `npm run test:browser` |

## Server

`deploy` runs Caddy for HTTPS, the web app, the API, PostgreSQL, and a daily backup. See [Running on a server](deployment.md).
