---
paths:
  - "apps/api/**/*.ts"
---

# API rules

`src/notes` is the smallest complete module. Follow its shape.

- One folder for each domain: `<name>.module.ts`, `.controller.ts`, `.service.ts`, `.schemas.ts`. Calculations without the database are in their own files with unit tests, such as `finance/summary.ts`.
- The project is ESM: relative imports end in `.js`. Code style is that of `apps/api/.prettierrc`, with single quotes.

## Input

- Every body and query has a zod schema: `@Body({ schema })`, `@Query({ schema })`. Use `z.strictObject`, so that unknown fields are refused, and give every text, list, and number a limit.
- Ids in the path use `ParseUUIDPipe`. New entries accept `...clientId`, except categories and budgets.
- `PATCH` uses `.partial().refine(hasChanges, NO_CHANGES)`, without defaults: a default would overwrite a field that was not sent. Where fields depend on each other, as in transactions, planned transactions, and events, `PUT` replaces the whole entry, and defaults are right.
- "Today" and the time zone come from the request. Do not assume them. Two places use the UTC date: closing a repeating task without `today`, and the name of an exported file.

## Access

- A guard protects every route. `@Public()` is only for health and sign-in.
- Take the user from `@OwnerId()`, never from the input, and use it in every `where`, also for changing and deleting. Something of another user answers 404 for an id in the path, 400 for a reference in the body, and 409 for a new entry with its id.
- A reference to an owned table is a foreign key with `owner_id`, such as `transactions_account_fk`. Otherwise an entry could point to data of someone else. `transactions.planned_id` and the sources of `reminders` are plain references, so there the service must check the owner.

## Storing

- Creating with an id uses `onConflictDoNothing`. The same content returns the stored row, other content gives 409. A table with a second unique key on its id needs it without a `target` (see `accounts.service.ts`).
- Rules between columns are checks in the database. Turn their errors into answers with `badRequestOnCheck`, `conflictOnDuplicate`, and `conflictOnReference`.
- Changes of several rows that belong together are in one transaction.
- Lists that grow without end have a `limit` with a maximum and a fixed order that ends with the id. Lists over dates limit the range. Accounts, categories, planned transactions, and budgets are returned whole.
- Return chosen columns and never `ownerId`.

Changing a table: skill `change-database`.
