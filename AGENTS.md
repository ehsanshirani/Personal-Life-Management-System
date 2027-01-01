# Instructions for coding agents

Personal Life Management System: money, tasks, calendar, reminders, and notes of one person, in Persian. A Next.js web app and an Expo mobile app share one NestJS API.

## Read first

- [TODO.md](TODO.md): what is done, what comes next, known limits
- [docs/architecture.md](docs/architecture.md): how the parts work together
- [docs/decisions/README.md](docs/decisions/README.md): read the decision of an area before you change it
- [README.md](README.md): commands, configuration, endpoints, and pages

Rules for each part are in `.claude/rules`. Claude Code loads them by itself when it opens a matching file. Other agents read the one they need:

| Part              | Rules                                |
| ----------------- | ------------------------------------ |
| `apps/api`        | [api.md](.claude/rules/api.md)       |
| `apps/web`        | [web.md](.claude/rules/web.md)       |
| `apps/mobile`     | [mobile.md](.claude/rules/mobile.md) |
| `packages/shared` | [shared.md](.claude/rules/shared.md) |
| Tests             | [tests.md](.claude/rules/tests.md)   |
| Markdown files    | [docs.md](.claude/rules/docs.md)     |

Steps for common work are in `.claude/skills/<name>/SKILL.md`: `continue-development`, `add-feature`, `change-database`, `check-changes`, and `update-holidays`.

## Rules for everything

1. **Language.** Everything in the repository is English: code, comments, documents, commits. The only file with Persian is `packages/shared/src/messages/fa.json`. Elsewhere, write a Persian character as a `\u` escape.
2. **The API decides.** Validation, calculations, and access are in `apps/api`. The web app has no API routes or Server Actions for them. A rule that the apps repeat to help the user is in `packages/shared`.
3. **Personal data has an owner.** Every query is limited to the signed-in user. The push tables belong to a session instead and are not exported, on purpose ([ADR 0022](docs/decisions/0022-web-push.md)).
4. **Money is integers** in the smallest unit: rials, not tomans. Never use floating point.
5. **Dates are texts.** A day is a Gregorian `YYYY-MM-DD` without a time zone. Jalali is for showing and entering. Never turn a day into a `Date` to calculate with it: use the helpers in `calendar`.
6. **Nothing is stored twice.** A form chooses the id of a new entry once, and the API answers a repeated request with the stored entry. Exceptions: a category has no such id, and a repeat answers 409 because its name is unique. A budget is set with `PUT`.
7. **No AI inside the product** is needed for any of its functions.
8. Prefer simple code over new layers, and existing helpers and components over new ones. Ask whether a new package is really needed.
9. The versions here are newer than most training data: Next.js 16, NestJS 12, Expo SDK 58, zod 4. Read the documentation that the `AGENTS.md` of each app names before you use an API you are not sure of.

## Working

- Work in small, complete steps: API, interface, tests, and documents together.
- Decide what is clear from the specification and the decisions. Ask the owner only about a real choice of the product, or something that cannot be undone.
- Independent parts can be built at the same time. Agree on the shared types and the database first, and let only one agent change `schema.ts`, migrations, `fa.json`, and `package.json`. `npm test` drops and creates `plms_test`, so each agent sets its own `TEST_DATABASE_URL` with a name that ends in `_test`. Only one `npm run test:browser` can run at a time.
- Before you finish, run what [check-changes](.claude/skills/check-changes/SKILL.md) says, and update `TODO.md`, `CHANGELOG.md`, and the decision.
- Report what you did not test.
- Push only when the owner has asked for it.

## Do not

- Touch the database `plms`, which has the real data of the owner, in tests or experiments. Tests use databases that end in `_test`.
- Change a migration that is committed. Add a new one.
- Commit `.env` files, backups, or exported data.
- Put amounts, titles, or other personal data in logs.

## Traps

- `npm run build` in `apps/web` replaces the files of a running `npm start`. Stop that server before, and start it again after.
- After `npm run test:browser`, the web build points to the API of the tests on port 4310. Build again before `npm start`.
- `API_URL` is stored in the web build. Changing it needs a new build.
- Headless Chrome cannot subscribe to notifications. Try them in a window.
- Ports: web 3100, API 4000, database 5442, browser tests 3310 and 4310.
