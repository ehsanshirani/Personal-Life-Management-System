# ADR 0026: Browser tests

- Status: Accepted
- Date: 2027-01-01

## Context

The unit tests check the rules, and the end-to-end tests of the API check the server. Nothing checked that the pages, the proxy, the API, and the database work together in a browser, or that a page still fits on a phone.

## Decision

- Playwright runs the main flows in Chromium. The tests are in `apps/web/e2e`, and `npm run test:browser` runs everything from the repository root.
- The command builds the API and the web app, recreates the database `plms_browser_test` with all migrations, starts both servers on ports 4310 and 3310, and stops them at the end. Playwright manages the servers, also after a failure.
- The production build is tested, not the development server, because it is what the user runs and it is faster.
- Every test gets a new user with a session, written directly to the database. So the tests run in parallel in any order, each starts without data, and the sign-in limit does not matter. Only the sign-in test uses the form, with a user made by `user:set`.
- A test prepares data through the API and does through the interface what it is about. Elements are found by role and name, with the texts of `fa.json`.
- There are no retries and no fixed waits. A test that fails only sometimes is a fault.
- Most tests use a desktop window. Every main page is also opened at 375 pixels with long names and large amounts. It must fit, have one main heading and names on all controls, and write no error to the console.

## Consequences

- The tests need the development database server and the browser, which `npx playwright install chromium` downloads once.
- The build stores the address of the API. After a run, `apps/web/.next` belongs to the tests: build again before `npm start`, and stop such a server before a run. The development servers are not affected.
- `E2E_SKIP_BUILD=1` uses the last build of a test run. It is only for changes of the tests themselves.
- The tests use the real date. Each computes its dates from today.
- A new main page must be added to the list in `pages.spec.ts`.
- Other browsers, the mobile app, and a full accessibility audit are not covered.
