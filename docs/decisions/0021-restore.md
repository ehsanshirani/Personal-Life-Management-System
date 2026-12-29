# ADR 0021: Restore from an exported file

- Status: Accepted
- Date: 2026-12-29

## Context

The export ([ADR 0015](0015-data-export.md)) keeps all ids, so that it can be read back: into a new installation or after a mistake. A restore must not become a new way to lose data, and a damaged file must not leave half of it behind.

## Decision

- `POST /import` takes the file of `GET /export/data.json` and adds all of its rows to the signed-in user, with their ids, times, and links. The owner never comes from the file.
- It works only for a user without any data, and otherwise answers 409. It never deletes, replaces, or merges. `GET /import` says whether the user has no data, so that the settings page can explain it first.
- Everything is added in one transaction. It locks the row of the user. Every new row refers to that one, so nothing else can be added at the same time, and only the first of two restores succeeds.
- An id that another user has gives 409, without saying which one.
- The rules for a row are derived from the table definitions. A column of a new type needs a rule of its own, and the API does not start without it. Rules between columns are left to the checks of the database. The answer names the table and the row, counted from 1. Times outside the years 1000 to 2999 are refused, because the Jalali calendar cannot show all of them.
- A row may refer only to rows of the same file. The database alone would accept a reminder for the event of another user.
- A column or a table that is newer than the file gets its default. An unknown version, table, or column is refused.
- A test exports a value in every column of every table, restores it for another user, and compares the two files. It fails for a new column until that has a value there too.
- The file is sent as `application/octet-stream`, up to 20 MB, which is enough for about 50,000 transactions. NestJS reads JSON bodies before it checks the session, up to 100 kB for all routes. It leaves this type alone, so the route reads the file itself, only after sign-in, and nothing changes for the other routes.
- The web page reads the file first and shows its date and how much it holds. Nothing is sent before the user confirms.

## Consequences

- To restore into an account that is not empty, its data must be deleted first. There is no button for that.
- A file is held in memory as a whole, several times its size for a moment. Only signed-in users can cause this.
- Every proxy on the way must let 20 MB through: `proxyClientMaxBodySize` of Next.js, which otherwise cuts the body off at 10 MB, and `request_body` in the `Caddyfile`.
- What only the forms check, such as the length of a title or the kind of a category, is not checked again. The app does not write such rows, but a file that was edited by hand can hold them.
- Times are exact to the millisecond, as in the file. The database had microseconds.
- The mobile app has no restore.
