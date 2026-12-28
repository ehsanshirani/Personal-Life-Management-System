# ADR 0013: Notes

- Status: Accepted
- Date: 2026-12-29

## Context

Some things to remember are neither a task nor an event: a list of books, a code word, a thought. They must be written in seconds and found again later, in Persian or in English.

## Decision

- A note has a title, a text, tags, and a pin. The title or the text can be empty, but not both. The database checks it too.
- The text is plain. There is no Markdown and no rich text, so nothing in a note is ever rendered as HTML.
- Tags are words stored in the note, not rows of their own. A tag exists as long as a note has it. A tag contains no comma, because the forms separate tags with a Latin or a Persian comma.
- Pinned notes come first, then the ones whose content changed last. `updatedAt` changes only when the title, the text, or the tags change, so pinning a note, or saving it unchanged, does not move it.
- A search finds the notes that contain every word of the query, anywhere in the title, the text, or the tags. Case does not matter. Arabic and Persian yeh and kaf are the same letter, and a half-space separates words like a space does.
- The search uses `ILIKE` without an index for the text. The notes of one person are few enough to read them all.

## Consequences

- A tag is renamed by editing each note that has it.
- A search finds parts of words, but it does not rank the results and does not know forms of a word.
- With many thousands of notes, the search would need a trigram index.
- An edit replaces the stored text. There is no history, and the last of two edits on two devices wins.
