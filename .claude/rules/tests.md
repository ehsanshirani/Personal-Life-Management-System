---
paths:
  - "**/*.{spec,test}.{ts,tsx}"
  - "**/*.e2e-spec.ts"
  - "apps/web/e2e/**"
---

# Test rules

- Test behavior that can break: calculations, limits, access, and what the user sees. Fix a fault together with a test that fails without the fix.
- No retries and no fixed waits. A test that fails only sometimes has a cause: find it, do not repeat the run.

## API, `apps/api/test`

- They use the real database `plms_test`, which each run creates again. Two runs at once need different names: set `TEST_DATABASE_URL`, which must end in `_test`.
- `createTestApp()` gives the app and a signed-in agent. Files run at the same time in one database. By default they share one user, so a file that deletes sessions or counts everything creates a user of its own (see `push.e2e-spec.ts`).
- For a new resource test: create, read, change, delete, wrong input, the same request twice, and that another user cannot reach it (404, and 400 for a reference to it).

## Browser, `apps/web/e2e`

- Every test has a new user, except the sign-in test. Prepare data with `create` from `fixtures.ts`, and do only what the test is about through the interface.
- Find elements by role and name, with the texts of `fa.json`, and never by class.
- Compute dates from today.

Commands: skill `check-changes`.
