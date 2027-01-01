---
name: add-feature
description: Add or extend a feature through all layers of this project - API, shared types, web, mobile, tests, and documents. Use for a new module, endpoint, page, form, or field.
---

# Add a feature

Work from the data to the interface. Leave out a layer that the feature does not need. `notes` is the smallest example in every layer.

1. **Decide.** Read the specification and the decisions of the area. Write down the rules, including what happens at the limits.
2. **Database.** Skill `change-database`.
3. **API.** Schemas, service, controller, and module, then `app.module.ts`. Test it in `apps/api/test`.
4. **Shared.** Types of the answers, rules of the form, formatting, and the texts in `fa.json`.
5. **Web.** `modules/<domain>/queries.ts`, components, and the page in `src/app/(app)`. Add a main page to the navigation and to `e2e/pages.spec.ts`.
6. **Mobile.** Only what is useful on the go, with the same shared rules. Put the rest in `TODO.md`.
7. **Other parts that may need it:**
   - search: `apps/api/src/search`
   - agenda, calendar, and dashboard
   - reminders and the text of a notification
   - quick capture: `packages/shared/src/capture`
   - export and restore: the test `exported-tables.spec.ts` fails until a new table is added
8. **Browser test** for the main flow, when it is new.
9. Check with the skill `check-changes`, then update the documents.
