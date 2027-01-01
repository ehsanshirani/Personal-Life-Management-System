---
paths:
  - "apps/mobile/**/*.{ts,tsx}"
---

# Mobile rules

`src/notes` with `src/app/new-note.tsx` and `src/app/note/[id].tsx` is a complete example with adding, editing, and deleting.

- Files in `src/app` are only routes. Everything else is in the folder of its domain. Forms open above the tabs.
- Reading uses `useLoad`, which loads again when the user comes back to the screen. Changing uses `useMutation`. There is no cache.
- Use the components of `src/ui`: `Screen`, `LoadState`, `FormScreen`, the fields, `Button`, `Text`. They bring the font, the right-to-left order, and light and dark.
- Take text, dates, amounts, and the rules of a form from `@plms/shared`. Do not write them again.
- One id for each opened form: `useState(() => randomUUID())` with `expo-crypto`.
- Put only ids in the address of a route, never text or amounts.
- The token is in the secure storage. Do not write it anywhere else or to the log.
- The app must keep running in Expo Go, unless the owner decides otherwise. Check a new package for that first.
- A module with a `.web.ts` beside it exists because the web preview needs something else. Change both.

The web preview shows layout and flow. It does not prove that something works on a phone, so say so in your report.
