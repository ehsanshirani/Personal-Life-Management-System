# ADR 0008: Mobile app and shared package

- Status: Accepted
- Date: 2026-12-28

## Context

The phone is for quick entry and a daily overview. It must show the same dates, amounts, and texts as the web app, and follow the same rules for a transaction.

## Decision

- `packages/shared` holds what both apps need and what does not depend on a platform: the interface text, Jalali dates, amounts, the types of the API, and the reading of a transaction form. It is TypeScript source without a build step.
- The API stays the only place that decides. The shared rules only tell the user earlier what to correct.
- The app uses Expo Router, with a tab for the dashboard and one for tasks. New transactions and new tasks open above them.
- The first version adds transactions and tasks, completes tasks, and dismisses reminders. Everything else is done on the web.
- The session token is kept in the secure storage of the phone and is left out of backups. When the API answers 401, the app forgets it and asks to sign in. Signing out without a connection also forgets it on the phone, but the session then ends on the server only when it expires.
- The interface is right-to-left on every phone, whatever its language is.
- A screen loads its data when it opens, when the user comes back to it, and after a change. There is no cache and no offline mode.

## Consequences

- The app works in Expo Go, so a phone can run it without a native build.
- The web preview exists only for development. It forgets the session on reload.
- Entering data without a connection needs a local store and a way to resolve conflicts. The ids chosen by the client already prevent double entries.
- An installed app needs HTTPS for the API, because phones block plain HTTP in released apps.
