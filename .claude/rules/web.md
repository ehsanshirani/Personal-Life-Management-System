---
paths:
  - "apps/web/**/*.{ts,tsx,css}"
---

# Web rules

`src/modules/notes` with `src/app/(app)/notes/page.tsx` is the smallest complete part. Follow its shape.

- Read the guide in `node_modules/next/dist/docs` of the repository root before you use a Next.js API. Cache Components are on: call `await io()` before reading the current time in a Server Component.
- Pages in `src/app/(app)` are short. They read `searchParams`, load data with `modules/<domain>/queries.ts`, and show components of the module.
- Reading uses `apiGet` on the server. Changing uses `useMutation`, which sends to `/api/*` and loads the page again. Only the reminder badge, notifications, the password, and the restore call `fetch` themselves.
- Use `"use client"` only where there is interaction.
- Filters, the page number, and the shown month are in the URL, with one function that reads them and one that writes them, both tested (`note-filter.ts`).

## Forms

- Use `Form`, the fields, and `Dialog` from `src/shared/components`.
- `const [newId] = useState(() => crypto.randomUUID())`: one id for each opened form.
- Show errors after the first try to save, next to the field. Keep the text when saving fails.
- Ask before deleting.

## Appearance

- Text comes from `@plms/shared/messages`. Digits in the interface are Persian: `toPersianDigits`, `formatAmount`, `formatDate`.
- The page is right-to-left. Use logical classes (`ps-`, `me-`, `text-start`), and `dir="auto"` for text of the user.
- Use the colors of `globals.css` and the classes of `styles.ts`, never a fixed color. Check light and dark.
- Controls are at least 44 pixels high (`min-h-11`) and have a visible or spoken name. Color is never the only sign.
- Every page fits in 375 pixels, also with long words and large amounts (`wrap-anywhere`, `min-w-0`).
- Show an empty state that says what to do next.

A new main page goes into the navigation, the list in `e2e/pages.spec.ts`, and the table in the README.
