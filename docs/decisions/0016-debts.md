# ADR 0016: Debts and installments

- Status: Accepted
- Date: 2026-12-29

## Context

The user lends money, borrows it, and pays loans in installments. What others owe and what the user owes must be right after every payment. Lending is not an expense, and getting the money back is not an income. A debt must not look like money that the user can spend.

## Decision

- A debt is an account of type `debt`, named after the person or the loan. A positive balance means that they owe the user, a negative one that the user owes.
- Lending, borrowing, and paying back are ordinary transfers between a normal account and the debt. So the balances follow from the transactions ([ADR 0003](0003-money-and-transactions.md)), and no summary or budget counts them.
- What was owed before the app was used is the opening balance.
- Interest and forgiven money are an ordinary expense or income on the debt account.
- When the money moves at the moment that the debt is added, one request (`POST /finance/accounts` with `transfer`) stores the account and the transfer in one database transaction. A failure leaves nothing behind. The client sends the `id` of the account, so a retry returns the stored debt, and the same `id` with other content is refused with 409.
- Installments are one planned transfer that repeats every Jalali month until the last one ([ADR 0010](0010-planned-transactions.md)). Reminders, recording, and skipping work as for every plan.
- An account never changes between a debt and a normal type. Its balance would get another meaning.
- Balances on the overview, the dashboard, the accounts page, and the phone leave debts out. They have their own page. Forms offer them after the normal accounts, with a label.
- Debts are archived and deleted by the same rules as accounts. The totals leave out archived debts.

## Consequences

- A payment above the rest is allowed after a warning. It turns the direction of the debt around.
- The debt does not know its interest. If the installments add up to more than the debt, the user records the difference as an expense or income on it.
- A payment that is recorded outside the plan does not settle an installment. The user skips that due date.
