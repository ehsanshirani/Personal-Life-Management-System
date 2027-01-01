# Changelog

The finished work, newest first. The reasons are in the [decisions](docs/decisions/README.md), the open work is in [TODO.md](TODO.md).

## 2027-01-01

- Documentation of the architecture and the open work, and instructions, rules, and skills for coding agents.
- Quick capture on the web and the phone: one Persian sentence fills in the form of an expense, income, task, event, or note ([ADR 0024](docs/decisions/0024-quick-capture.md)).
- Notifications for due reminders in the browser, also while the app is closed ([ADR 0022](docs/decisions/0022-web-push.md)).
- The web app can be installed and has an offline page ([ADR 0023](docs/decisions/0023-installable-web-app.md)).
- Week view with hours, and year view with holidays ([ADR 0025](docs/decisions/0025-week-and-year-views.md)).
- Tests of the main flows in a browser ([ADR 0026](docs/decisions/0026-browser-tests.md)).
- Fixed: the same new account sent twice at the same moment could end in a server error.

## 2026-12-29

- Debts and installments, tags, checklists, and repetition for tasks, holidays and lunar dates, insights, search, and restore from a file (ADR [0016](docs/decisions/0016-debts.md) to [0021](docs/decisions/0021-restore.md)).
- Budgets, monthly report, notes, agenda, export, and settings (ADR [0011](docs/decisions/0011-budgets.md) to [0015](docs/decisions/0015-data-export.md)).
- Planned and recurring transactions ([ADR 0010](docs/decisions/0010-planned-transactions.md)).
- A limit on sign-in attempts for each address ([ADR 0007](docs/decisions/0007-authentication.md)).

## 2026-12-28

- Setup for a server with HTTPS and daily backups ([ADR 0009](docs/decisions/0009-deployment.md)).
- First version of the mobile app ([ADR 0008](docs/decisions/0008-mobile-app.md)).
- Sign-in with email and password ([ADR 0007](docs/decisions/0007-authentication.md)).
- Dashboard, reminders, calendar, events, and tasks (ADR [0005](docs/decisions/0005-calendar-and-events.md) and [0006](docs/decisions/0006-reminders.md)).

## 2026-12-26

- Accounts, categories, and transactions, in the API and on Persian web pages (ADR [0003](docs/decisions/0003-money-and-transactions.md) and [0004](docs/decisions/0004-persian-web-interface.md)).
- The repository with the web app, the mobile app, and one shared API with PostgreSQL (ADR [0001](docs/decisions/0001-shared-nestjs-backend.md) and [0002](docs/decisions/0002-postgresql-and-drizzle.md)).
