# ADR 0020: Search

- Status: Accepted
- Date: 2026-12-29

## Context

The user remembers a word or an amount, but not whether it was a transaction, a task, or a note. One field must find it everywhere, in Persian and in English.

## Decision

- `GET /search` looks in transactions, planned transactions, tasks, events, notes, accounts, and categories. It returns the first few results of each kind and the number of all of them.
- A row is found when its texts together contain every word of the query, as in the notes ([ADR 0013](0013-notes.md)). Both use the same matching. It now also takes Persian, Arabic, and Latin digits as the same.
- A transaction is found by its description and by the names of its category and accounts. A task is found by its title, description, tags, and checklist.
- A query that is an amount also finds the transactions with exactly that amount, as the user reads it: `2,000,000` is 2,000,000 tomans, dollars, or euros. For a transfer, the received amount counts too.
- There is no ranking across kinds. Each kind has its natural order: the newest first, open tasks before closed ones, and what is archived last.
- A result links to the page where it is managed. "More" opens the notes page for notes, and up to 20 results of that kind on the search page for the others.
- The searched text is personal. The API never logs it, not even when the database fails, and it is sent nowhere else.

## Consequences

- Each search reads all rows of the user, without an index for the text. That is fast enough for the data of one person. With very many rows it would need a trigram index.
- Beyond 20 results of a kind, the user adds a word.
- A task, a planned transaction, an account, or a category has no page of its own. Its result opens the list that contains it.
- The searched text is in the URL of the search page, and so in the history of the browser. In development, Next.js also prints it in the terminal.
