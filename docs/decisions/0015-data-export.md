# ADR 0015: Data export

- Status: Accepted
- Date: 2026-12-29

## Context

The user owns the data and must be able to take it out without access to the server. The daily backup of the database ([ADR 0009](0009-deployment.md)) is for repairing the system, not for reading. Transactions are also wanted in a spreadsheet.

## Decision

- `GET /export/data.json` is everything: all rows of the owner, with all columns except the owner's id. It holds nothing of users, passwords, or sessions.
- All tables are read in one read-only transaction with a single snapshot, so no row refers to one that is missing.
- A test compares the exported tables with the schema. A new table with an `owner_id` fails it until it is exported too.
- The file has a `version`. It is raised when the meaning of a field changes or a field goes away, not for new fields.
- `GET /export/transactions.csv` is for spreadsheets, with an optional range of dates. It is UTF-8 with a byte order mark, because Excel does not read Persian text without it.
- The CSV has the Gregorian and the Jalali date, and amounts as they are on paper: rials without decimals, dollars and euros with two. Column names and types stay English, so that formulas and scripts can rely on them.
- A name or description that starts with `=`, `+`, `-`, `@`, a tab, or a carriage return gets a `'` in front. A spreadsheet would otherwise run it as a formula.
- Both answers are sent with `Cache-Control: no-store`.

## Consequences

- The files are not encrypted. The settings page says so.
- The app shows tomans, but the CSV has rials.
- The CSV changes some texts by the added `'`. The JSON file has the exact data.
- The JSON file keeps all ids, so that it can be restored ([ADR 0021](0021-restore.md)).
- The date in the file name is in UTC, so shortly after midnight in Tehran it is still the day before.
- Each file is built in memory, which is enough for the data of one person.
