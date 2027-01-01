---
name: check-changes
description: Run the right checks for a change in this project and look at it in the browser. Use before finishing, committing, or reporting work as done.
---

# Check a change

The database must run: `npm run db:up`.

## While working

Run only what the change touches:

| Changed           | Command                                                                                |
| ----------------- | -------------------------------------------------------------------------------------- |
| API calculations  | `npm run test --workspace api`                                                         |
| One API test file | in `apps/api`: `npx vitest run --config ./vitest.config.e2e.ts test/notes.e2e-spec.ts` |
| Shared package    | `npm run test --workspace @plms/shared`                                                |
| Web               | `npm run test --workspace web`                                                         |
| One browser test  | `npm run test:browser -- notes-and-search`                                             |
| Mobile            | `npm run test --workspace mobile`                                                      |

## Before finishing

```bash
npm run typecheck
npm run lint
npm test
npm run test:browser
npm run build
```

- Stop a running `npm start` of the web app before the last two, and start it again after. `npm run build` comes last, because the browser tests leave a build for their own API.
- For a change of the mobile app, also create the bundle in `apps/mobile`, into a temporary folder: `npx expo export --platform android --output-dir <folder>`
- Format the changed files: `npx prettier --write <files>`. Leave out `apps/api/drizzle`.
- Look for Persian outside `fa.json`, in the root of the repository. No output is the good result:

  ```bash
  git grep -IlP --untracked "[\x{0600}-\x{06FF}]" -- ":!packages/shared/src/messages/fa.json"
  ```

- For a change only in documents, formatting and links are enough.

## In the browser

Tests do not see whether a page looks right. Open the changed pages at 375 and 1280 pixels, in light and dark, with no data, with long texts, and with large amounts.

Never try things out with the data of the owner. Use another database with a name that ends in `_test`, and another port for the API.

## Report

Say what failed, what you left out, and what was only seen in the web preview and not on a phone.
