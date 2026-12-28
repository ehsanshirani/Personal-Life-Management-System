# Personal Life Management System

One place to manage your time, money, and life.

- [Product specification](docs/product-specification.md)
- [ADR 0001: One NestJS backend for web and mobile](docs/decisions/0001-shared-nestjs-backend.md)
- [ADR 0002: PostgreSQL with Drizzle ORM](docs/decisions/0002-postgresql-and-drizzle.md)
- [ADR 0003: Money and transactions](docs/decisions/0003-money-and-transactions.md)
- [ADR 0004: Persian web interface](docs/decisions/0004-persian-web-interface.md)
- [ADR 0005: Calendar and events](docs/decisions/0005-calendar-and-events.md)
- [ADR 0006: Reminders](docs/decisions/0006-reminders.md)

## Structure

| Path          | Stack               | Dev URL                 |
| ------------- | ------------------- | ----------------------- |
| `apps/web`    | Next.js             | <http://localhost:3100> |
| `apps/mobile` | React Native (Expo) | Expo dev server         |
| `apps/api`    | NestJS              | <http://localhost:4000> |

## Getting started

Docker is required for the local database. From the repository root:

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run db:up
npm run db:migrate
```

Then run each app in its own terminal:

```bash
npm run dev:api
npm run dev:web
npm run dev:mobile
```

## Configuration

| App    | Variable              | Default                                                     |
| ------ | --------------------- | ----------------------------------------------------------- |
| api    | `HOST`                | `127.0.0.1`, because the API has no authentication yet      |
| api    | `PORT`                | `4000`                                                      |
| api    | `CORS_ORIGINS`        | `http://localhost:3100` (comma-separated)                   |
| api    | `DATABASE_URL`        | required, see `apps/api/.env.example`                       |
| web    | `API_URL`             | `http://localhost:4000`                                     |
| mobile | `EXPO_PUBLIC_API_URL` | `http://localhost:4000` (`http://10.0.2.2:4000` on Android) |

For web and mobile, copy the app's `.env.example` to `.env.local`. On a physical device, set `EXPO_PUBLIC_API_URL` to your computer's LAN address and `HOST=0.0.0.0` for the API. Anyone on that network can then read and change your data, so use it only on a network you trust. The API reads `apps/api/.env`; variables already set in the environment win.

## Finance API

| Endpoint                           | Purpose                                            |
| ---------------------------------- | -------------------------------------------------- |
| `/finance/accounts`                | Accounts with their current balance                |
| `/finance/categories`              | Income and expense categories                      |
| `/finance/transactions`            | Income, expenses, and transfers, with filters      |
| `/finance/summary?from=...&to=...` | Income, expense, and net per currency and category |

Amounts are integers: rials for `IRR`, cents for `USD` and `EUR`. Clients show `IRR` in tomans (1 toman = 10 rials). See [ADR 0003](docs/decisions/0003-money-and-transactions.md).

## Tasks API

`/tasks` lists, creates, edits, and deletes tasks. The list needs `today=YYYY-MM-DD`, the date where the user is, and takes a `view`:

| View       | Open tasks                                                        |
| ---------- | ----------------------------------------------------------------- |
| `open`     | All of them, including tasks without a date                       |
| `overdue`  | The due date has passed                                           |
| `today`    | Due today, or already started and not overdue                     |
| `upcoming` | Starting after today, or without a start date and due after today |

`done` and `canceled` list the closed tasks. The first four sort by date, then priority. Dates are Gregorian and have no time zone. `dueFrom` and `dueTo` limit any view to a range of due dates.

## Events API

`/events` creates, replaces (`PUT`), and deletes events. The list needs `from`, `to` (at most one year), and `timeZone`, the zone where the user is. It returns the `occurrences` in that range, in that zone, and the `events` they belong to. See [ADR 0005](docs/decisions/0005-calendar-and-events.md).

## Reminders API

Events and tasks have a `reminders` list: minutes before the start, up to 10 values. All-day events and tasks start at 00:00, so `-540` means 09:00 on the day and `900` means 09:00 on the day before. A task needs a due date for its reminders to come.

`GET /reminders?timeZone=...` returns the reminders that are `due` and the `upcoming` ones of the next 30 days. `POST /reminders/:id/dismiss` with `through`, the `remindAt` that the user has seen, removes a due reminder. See [ADR 0006](docs/decisions/0006-reminders.md).

## Web pages

| Page                    | Purpose                                                                   |
| ----------------------- | ------------------------------------------------------------------------- |
| `/`                     | Dashboard: due reminders, tasks, the next 7 days, balances, and quick add |
| `/finance`              | Monthly summary, account balances, latest transactions                    |
| `/finance/transactions` | Add, edit, delete, and filter transactions                                |
| `/finance/accounts`     | Manage accounts                                                           |
| `/finance/categories`   | Manage categories                                                         |
| `/tasks`                | Add, edit, complete, and delete tasks                                     |
| `/calendar`             | Jalali or Gregorian month with events and due tasks                       |
| `/reminders`            | Due reminders and those of the next 30 days                               |

Interface text is in `apps/web/src/messages/fa.json`, the only file that may contain Persian.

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
