# ADR 0011: Budgets

- Status: Accepted
- Date: 2026-12-29

## Context

The user wants to know how much of this month's money is left, for one category or for everything. A limit usually stays the same for many months, and changing it must not rewrite the months that are over.

## Decision

- A budget is a monthly limit for one expense category, or for all expenses together, in one currency.
- It is stored as the changes of the limit, not as a row for each month. A row holds from its month until the next row of the same category and currency. A row without an amount ends the budget there.
- The API sets a limit "from this month on" with one idempotent request. The unique key is the category, the currency, and the month, so repeating the request changes nothing.
- An edit in an earlier month holds only until the next stored change. What the user set for a later month stays, also when the budget is removed in an earlier month. The API returns the date of that next change, and the interface mentions it.
- An end that has no limit before it is deleted. It would cut off a budget that is added later for an earlier month.
- The spent amount is computed from the transactions, in the same way as the monthly summary: only expenses, only accounts of the budget's currency. The budget of all expenses also counts those without a category.
- The API receives a month as its first and last day and knows nothing about the calendar. The interface sends Jalali months.
- An archived category keeps its budget, but is not offered for a new one. Deleting a category deletes its budgets.

## Consequences

- A limit for a single month takes two changes: one for that month, and one for the month after it.
- What is left of a month is not carried over to the next one.
- A limit that starts in the middle of a month holds from the next month on, because it is not there on the first day.
