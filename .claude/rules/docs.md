---
paths:
  - "**/*.md"
---

# Rules for documents

- Plain, short English. Say what is true now. History belongs in `CHANGELOG.md`.
- One place for each fact, and links from elsewhere:
  - `TODO.md`: open work, known limits, and a short list of what is done
  - `CHANGELOG.md`: finished work that the user or a developer notices
  - `docs/architecture.md`: how the parts work together
  - `docs/decisions`: why. Sections: Context, Decision, Consequences. Add a new file to its `README.md`
  - `README.md`: commands, configuration, endpoints, and pages
  - `.claude/rules` and `AGENTS.md`: what a coding agent must know that the code does not show
- When a change makes a decision untrue, update the decision in the same commit.
- Keep the marked blocks in the `AGENTS.md` of the apps. Tools write them.
- Format with `npx prettier --write <file>`.
