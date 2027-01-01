---
name: continue-development
description: Continue building this project with the next open work. Use when the owner says continue, go on, start the next round, or asks what is left.
---

# Continue the development

1. Read `TODO.md`, the top of `CHANGELOG.md`, and `git status`. Unfinished changes come first.
2. Take what the owner named, otherwise the section "Next" of `TODO.md`. Read the decisions of that area and the matching part of `docs/product-specification.md`.
3. Check in the code that the work is really open.
4. Say in a few lines what you will build. Ask only when a choice changes the product or cannot be undone.
5. Build it with the skill `add-feature`. For several independent parts, first settle the shared types, the migration, and the texts yourself, then build the parts at the same time.
6. Read the whole change once more as a critical reviewer: access of another user, the same request twice, time zones and midnight, rounding, 375 pixels, dark mode, keyboard.
7. Check it with the skill `check-changes`, and look at it in the browser.
8. Update the documents:
   - `TODO.md`: check off or remove what is done, and add what you found or left out
   - `CHANGELOG.md`: what is new
   - a decision for each choice that someone could later question
   - `README.md` for new endpoints, pages, commands, or variables
9. Commit in English. Push when the owner has asked for it.
10. Report: what is new, what was tested and what was not, known limits, what the owner must do, and one proposal for the next step.
