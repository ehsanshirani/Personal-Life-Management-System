# ADR 0003: Money and transactions

Status: Accepted (2026-12-26)

## Decision

- Each account has one fixed currency: `IRR`, `USD`, or `EUR`.
- Amounts are positive integers in the smallest stored unit: rial for `IRR`, cent for `USD` and `EUR`. No floating point.
- Iranian amounts are stored in rials and shown in tomans. Conversion is a display concern of the clients.
- A transaction is an income, an expense, or a transfer. A transfer is one row with two account sides, so it is atomic. Between currencies it records both amounts.
- Balances and reports are always derived from transactions, never stored.
- Transfers are excluded from income and expense. Totals are reported per currency and never added across currencies.
- `occurredOn` is a calendar date without a time zone, always Gregorian in the API. Clients convert it for display.
- Clients may send their own transaction `id`. Repeating the same request returns the stored transaction instead of recording it twice.
- Accounts and categories that have transactions cannot be deleted, only archived.

## Consequences

- Until authentication exists ([ADR 0007](0007-authentication.md) added it), all data belongs to one local user (`LOCAL_OWNER_ID`) and the API listens on loopback only. Every finance row already has an owner.
- One amount is limited to 10,000,000,000,000 units so that sums stay exact in JavaScript.
