---
paths:
  - "packages/shared/**"
---

# Rules for the shared package

- Here is what both apps need or could need, and only what runs on both: no React, no Node.js, no browser API. The API does not use this package.
- It has no build step. Apps import the source by path: `@plms/shared/finance/money`.
- Types in `types.ts` describe the answers of the API. Change them together with the API.
- `src/messages/fa.json` has all text of the interface and is the only file with Persian. Reuse `common` and `errors` before adding a text. Use short, friendly, formal Persian, a zero-width non-joiner where it belongs, and Persian digits.
- In code and tests, write Persian characters as `\u` escapes.
- Days are `IsoDate`. Calculate with `calendar/jalali.ts` and `calendar/calendar-system.ts`.
- `capture` never guesses: what it does not understand stays in the title, and an unclear amount stays empty. Add a test for each new form of a sentence, and one for a similar sentence that must not change.
- New rules and calculations get unit tests.
