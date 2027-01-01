# ADR 0009: Deployment

- Status: Accepted
- Date: 2026-12-28

## Context

The app has one user, financial data, and must be reachable from a phone anywhere. The hosting provider is not chosen yet.

## Decision

- Everything runs with Docker Compose on one Linux server, so any provider that offers a virtual server will do. The files are in `deploy`.
- Caddy is the only service with open ports. It gets and renews the HTTPS certificate by itself. It sends `/api/*` to the API and everything else to the web app.
- The web app and the database are in internal networks without access to the internet. The web app cannot reach the database. The API can reach the internet, only to send notifications ([ADR 0022](0022-web-push.md)), and cannot be reached from there.
- Migrations run in a container of their own before the API starts. If one fails, the API does not start.
- The database is backed up once a day with `pg_dump`. A backup is checked for readability before it counts, and is deleted after 30 days.
- A restore loads the backup into a new database and swaps the names only when all of it was loaded. The previous database stays on the server.

## Consequences

- An update stops the app for some seconds.
- Backups are on the same server, unencrypted. They protect against mistakes, not against losing the server, so they must be copied to another place too.
- The API trusts the client address that Caddy reports, to limit sign-in attempts for each address. With another proxy or a CDN in front of Caddy, all visitors would share an address until Caddy is told to trust that proxy.
- There is no monitoring. `docker compose ps` shows a service as unhealthy, also when the newest backup is too old.
