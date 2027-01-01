# Personal Life Management System

One place to manage your time, money, and life.

- [Product specification](docs/product-specification.md)
- [ADR 0001: One NestJS backend for web and mobile](docs/decisions/0001-shared-nestjs-backend.md)
- [ADR 0002: PostgreSQL with Drizzle ORM](docs/decisions/0002-postgresql-and-drizzle.md)
- [ADR 0003: Money and transactions](docs/decisions/0003-money-and-transactions.md)
- [ADR 0004: Persian web interface](docs/decisions/0004-persian-web-interface.md)
- [ADR 0005: Calendar and events](docs/decisions/0005-calendar-and-events.md)
- [ADR 0006: Reminders](docs/decisions/0006-reminders.md)
- [ADR 0007: Authentication](docs/decisions/0007-authentication.md)
- [ADR 0008: Mobile app and shared package](docs/decisions/0008-mobile-app.md)
- [ADR 0009: Deployment](docs/decisions/0009-deployment.md)
- [ADR 0010: Planned transactions](docs/decisions/0010-planned-transactions.md)
- [ADR 0011: Budgets](docs/decisions/0011-budgets.md)
- [ADR 0012: Monthly report](docs/decisions/0012-monthly-report.md)
- [ADR 0013: Notes](docs/decisions/0013-notes.md)
- [ADR 0014: Agenda](docs/decisions/0014-agenda.md)
- [ADR 0015: Data export](docs/decisions/0015-data-export.md)
- [ADR 0016: Debts and installments](docs/decisions/0016-debts.md)
- [ADR 0017: Tags, checklists, and repeating tasks](docs/decisions/0017-task-details.md)
- [ADR 0018: Holidays](docs/decisions/0018-holidays.md)
- [ADR 0019: Insights](docs/decisions/0019-insights.md)
- [ADR 0020: Search](docs/decisions/0020-search.md)
- [ADR 0021: Restore from an exported file](docs/decisions/0021-restore.md)
- [ADR 0022: Notifications with Web Push](docs/decisions/0022-web-push.md)
- [ADR 0023: Installable web app](docs/decisions/0023-installable-web-app.md)
- [ADR 0024: Quick capture](docs/decisions/0024-quick-capture.md)
- [ADR 0025: Week and year views](docs/decisions/0025-week-and-year-views.md)
- [ADR 0026: Browser tests](docs/decisions/0026-browser-tests.md)

## Structure

| Path              | Stack               | Dev URL                 |
| ----------------- | ------------------- | ----------------------- |
| `apps/web`        | Next.js             | <http://localhost:3100> |
| `apps/mobile`     | React Native (Expo) | Expo dev server         |
| `packages/shared` | TypeScript          | Used by web and mobile  |
| `apps/api`        | NestJS              | <http://localhost:4000> |

## Getting started

Docker is required for the local database. From the repository root:

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run db:up
npm run db:migrate
npm run user:set
```

`user:set` asks for the email and password that you sign in with. Run it again to change them or after losing the password; every device must then sign in again.

Then run each app in its own terminal:

```bash
npm run dev:api
npm run dev:web
npm run dev:mobile
```

## Configuration

| App    | Variable              | Default                                                                    |
| ------ | --------------------- | -------------------------------------------------------------------------- |
| api    | `HOST`                | `127.0.0.1`                                                                |
| api    | `PORT`                | `4000`                                                                     |
| api    | `CORS_ORIGINS`        | `http://localhost:3100` (comma-separated)                                  |
| api    | `DATABASE_URL`        | required, see `apps/api/.env.example`                                      |
| api    | `COOKIE_SECURE`       | `true`; `false` lets a browser sign in over plain HTTP outside `localhost` |
| api    | `TRUST_PROXY`         | `false`; `true` only behind one reverse proxy that sets `X-Forwarded-For`  |
| web    | `API_URL`             | `http://localhost:4000`                                                    |
| mobile | `EXPO_PUBLIC_API_URL` | `http://localhost:4000` (`http://10.0.2.2:4000` on Android)                |

For web and mobile, copy the app's `.env.example` to `.env.local`. The API reads `apps/api/.env`; variables already set in the environment win.

## Authentication

Every endpoint except `/health`, `/auth/login`, and `/auth/token` needs a session, and answers 401 without one.

| Endpoint             | Purpose                                                               |
| -------------------- | --------------------------------------------------------------------- |
| `POST /auth/login`   | Signs a browser in with a cookie                                      |
| `POST /auth/token`   | Returns a `token` for the mobile app, for `Authorization: Bearer ...` |
| `POST /auth/logout`  | Ends the session                                                      |
| `PUT /auth/password` | Changes the password and ends all other sessions                      |

The first two take `email` and `password`, the last one `currentPassword` and `newPassword`. A session lasts 30 days. See [ADR 0007](docs/decisions/0007-authentication.md).

## Finance API

| Endpoint                                        | Purpose                                            |
| ----------------------------------------------- | -------------------------------------------------- |
| `/finance/accounts`                             | Accounts and debts with their current balance      |
| `/finance/categories`                           | Income and expense categories                      |
| `/finance/transactions`                         | Income, expenses, and transfers, with filters      |
| `/finance/planned`                              | Expected transactions, once or recurring           |
| `/finance/planned/due?from=...&to=...`          | Open due dates of planned transactions             |
| `/finance/budgets?from=...&to=...`              | Monthly limits and what was spent                  |
| `/finance/reports/monthly?until=...&months=...` | The summary of each month                          |
| `/finance/summary?from=...&to=...`              | Income, expense, and net per currency and category |

Amounts are integers: rials for `IRR`, cents for `USD` and `EUR`. Clients show `IRR` in tomans (1 toman = 10 rials). See [ADR 0003](docs/decisions/0003-money-and-transactions.md).

A planned transaction changes no balance. `nextOn` is its next due date. `POST /finance/planned/:id/record` with `dueOn`, `occurredOn`, and `amount` turns that due date into a transaction, and `POST /finance/planned/:id/skip` with `dueOn` passes over it. See [ADR 0010](docs/decisions/0010-planned-transactions.md).

`PUT /finance/budgets` with `categoryId` (null for all expenses), `currency`, `startsOn`, and `amount` sets a monthly limit from that month on. A null `amount` ends it. See [ADR 0011](docs/decisions/0011-budgets.md).

A debt is an account of type `debt`: a positive balance is owed to the user, a negative one by the user. `POST /finance/accounts` with a `transfer` records the lent or borrowed money together with the debt. See [ADR 0016](docs/decisions/0016-debts.md).

## Tasks API

`/tasks` lists, creates, edits, and deletes tasks. The list needs `today=YYYY-MM-DD`, the date where the user is, and takes a `view`:

| View       | Open tasks                                                        |
| ---------- | ----------------------------------------------------------------- |
| `open`     | All of them, including tasks without a date                       |
| `overdue`  | The due date has passed                                           |
| `today`    | Due today, or already started and not overdue                     |
| `upcoming` | Starting after today, or without a start date and due after today |

`done` and `canceled` list the closed tasks. The first four sort by date, then priority. Dates are Gregorian and have no time zone. `dueFrom` and `dueTo` limit any view to a range of due dates.

`tag` limits any view to tasks with that tag, and `GET /tasks/tags` counts the tags of open tasks. A task also has a `checklist` of `{ text, done }` and a `recurrence` like an event, which needs a due date. Changing a repeating task to `done` or `canceled` creates the next one. Send `today` with that change, so that missed dates are skipped. See [ADR 0017](docs/decisions/0017-task-details.md).

## Events API

`/events` creates, replaces (`PUT`), and deletes events. The list needs `from`, `to` (at most one year), and `timeZone`, the zone where the user is. It returns the `occurrences` in that range, in that zone, and the `events` they belong to. See [ADR 0005](docs/decisions/0005-calendar-and-events.md).

## Notes API

`/notes` lists, creates, edits, and deletes notes. `search` finds the notes that contain every word, `tag` those with one tag, and `/notes/tags` lists the tags in use. See [ADR 0013](docs/decisions/0013-notes.md).

## Search API

`GET /search?q=...` finds transactions, planned transactions, tasks, events, notes, accounts, and categories that contain every word. An amount such as `2,000,000` also finds the transactions with exactly that amount. `limit` (5 by default, at most 20) is for each kind, and `total` counts all of them. See [ADR 0020](docs/decisions/0020-search.md).

## Insights API

| Endpoint                                  | Purpose                                                               |
| ----------------------------------------- | --------------------------------------------------------------------- |
| `/insights/tasks?until=...&timeZone=...`  | Completed and late tasks of each week, and the open tasks now         |
| `/insights/cash-flow?from=...&months=...` | Expected balance of the coming months, from planned transactions only |

Weeks go from Saturday to Friday. The forecast is not certain: it knows only what is planned. See [ADR 0019](docs/decisions/0019-insights.md).

## Export API

`GET /export/data.json` downloads all data of the user, and `GET /export/transactions.csv` the transactions, with an optional `from` and `to`. See [ADR 0015](docs/decisions/0015-data-export.md).

`POST /import` restores the file of `/export/data.json` for a user without any data, all or nothing. It is sent as `Content-Type: application/octet-stream`, up to 20 MB. `GET /import` returns `isEmpty`, whether a restore is possible. See [ADR 0021](docs/decisions/0021-restore.md).

## Reminders API

Events, tasks, and planned transactions have a `reminders` list: minutes before the start, up to 10 values. All-day events, tasks, and planned transactions start at 00:00, so `-540` means 09:00 on the day and `900` means 09:00 on the day before. A task needs a due date for its reminders to come.

`GET /reminders?timeZone=...` returns the reminders that are `due` and the `upcoming` ones of the next 30 days. `POST /reminders/:id/dismiss` with `through`, the `remindAt` that the user has seen, removes a due reminder. See [ADR 0006](docs/decisions/0006-reminders.md).

## Push API

The API sends due reminders to browsers that subscribed, also while the app is closed. It looks for them once a minute and needs no setup.

`GET /push/key` returns the `publicKey` to subscribe with. `PUT /push/subscription` with `endpoint`, `keys` (`p256dh` and `auth`), and `timeZone` stores the browser for the current session, and `DELETE /push/subscription` removes it. `POST /push/test` sends a test notification: 404 without a subscription, 502 when the push service does not accept it. See [ADR 0022](docs/decisions/0022-web-push.md).

## Web pages

| Page                    | Purpose                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `/`                     | Dashboard: quick capture from one sentence, quick add, due reminders, payments, tasks, the next 7 days, and balances |
| `/login`                | Sign in                                                                                                              |
| `/finance`              | Monthly summary, account balances, latest transactions                                                               |
| `/finance/transactions` | Add, edit, delete, and filter transactions                                                                           |
| `/finance/planned`      | Expected transactions: record, skip, edit, and delete                                                                |
| `/finance/budgets`      | Monthly limits, and what is left of them                                                                             |
| `/finance/reports`      | Income and expenses over 6 or 12 months, by category                                                                 |
| `/finance/debts`        | Debts and receivables: payments and installments                                                                     |
| `/finance/accounts`     | Manage accounts                                                                                                      |
| `/finance/categories`   | Manage categories                                                                                                    |
| `/tasks`                | Add, edit, complete, and delete tasks, with tags, checklists, and repetition                                         |
| `/calendar`             | Jalali or Gregorian month with holidays, the lunar date, events, due tasks, and payments                             |
| `/calendar/week`        | Seven days with their hours, so that free time is visible. On a phone, seven lists                                   |
| `/calendar/year`        | Twelve small months with holidays and a mark on days that have something                                             |
| `/calendar/agenda`      | The same as a list of 30 days, with what is overdue and the occasions of each day                                    |
| `/reminders`            | Due reminders and those of the next 30 days                                                                          |
| `/notes`                | Notes with tags and search                                                                                           |
| `/insights`             | Expected balance of the coming months, and completed tasks                                                           |
| `/search`               | One search in all parts, grouped by kind                                                                             |
| `/settings`             | Notifications, download or restore the data, and change the password                                                 |

The browser can install the web app. A service worker (`/sw.js`) shows notifications and an offline page, and stores no data. Notifications are turned on in the settings. They need HTTPS, except on `localhost`, and on an iPhone the app must be on the home screen first. See [ADR 0023](docs/decisions/0023-installable-web-app.md).

Interface text is in `packages/shared/src/messages/fa.json`, the only file that may contain Persian.

## Mobile app

The app has the dashboard with quick capture, the agenda of the next 30 days, the task lists, notes, and forms for a new transaction, a new task, a new event, and recording a planned transaction. Accounts, categories, budgets, planned transactions, and changes to an existing event are on the web.

To run it on a phone in the same network:

1. Set `HOST=0.0.0.0` in `apps/api/.env`.
2. Set `EXPO_PUBLIC_API_URL=http://<LAN address of the computer>:4000` in `apps/mobile/.env.local`.
3. Restart `npm run dev:api` and run `npm run dev:mobile`.
4. Install Expo Go on the phone and scan the QR code.

The connection is not encrypted, so use this only on a network you trust.

For a preview in the browser, add `http://localhost:8081` to `CORS_ORIGINS` of the API and run `npm run web --workspace mobile`.

## Server

`deploy` holds the setup for a server, with HTTPS and daily backups. See [Running on a server](docs/deployment.md).

## Database

PostgreSQL listens on port `5442` locally. After changing `apps/api/src/db/schema.ts`:

```bash
npm run db:generate -- --name describe_the_change
npm run db:migrate
```

`npm run db:down` stops the database and keeps its data.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` needs the database running. It recreates a separate `plms_test` database and never touches `plms`.

`npm run test:browser` runs the main flows in Chromium. It needs the database running, and once `npx playwright install chromium`. It builds both apps, recreates a separate `plms_browser_test` database, and uses ports 3310 and 4310. Afterwards, build the web app again before starting it with `npm start`. While only the tests change, set `E2E_SKIP_BUILD=1` to skip the build.
