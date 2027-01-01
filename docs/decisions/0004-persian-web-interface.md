# ADR 0004: Persian web interface

Status: Accepted (2026-12-26)

## Decision

- The interface is Persian and right-to-left. All of its text lives in `packages/shared/src/messages/fa.json`, the only file that may contain Persian. Code, comments, and docs stay English.
- Dates are shown and entered in the Jalali calendar and converted with `jalaali-js`. The API keeps receiving Gregorian dates. "Today" is the date in Tehran.
- `IRR` amounts are shown and entered in tomans, with at most one decimal place (1 toman = 10 rials). Parsing and formatting use integers, never floating point.
- Server Components read from the API. The browser sends changes to `/api/*`, which Next.js forwards to the API, and then refreshes the page data. There is no business logic in Next.js.

## Consequences

- In development the web server listens on loopback only. The API has asked for a session since [ADR 0007](0007-authentication.md).
- `API_URL` is read at build time for the `/api/*` rewrite, so changing it needs a new build.
- Jalali conversion is tested against the platform calendar for every day from 2020 to 2040.
