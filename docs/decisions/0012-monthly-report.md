# ADR 0012: Monthly report

- Status: Accepted
- Date: 2026-12-29

## Context

The overview shows one month. The user also wants to see how income and expenses change over months, and where the money of a month went compared with the month before. The months of the interface are Jalali, which PostgreSQL does not know.

## Decision

- One request returns up to 24 whole months, oldest first. The API computes the first day of each month and gives the list to PostgreSQL, which groups all transactions of the period in one query.
- Each month goes through the same function as the summary of the overview, so both always show the same numbers. Transfers are left out, and currencies stay apart.
- The report is computed at each request. Nothing is stored that could become out of date.
- The average monthly expense counts only the months that have income or expenses in that currency, and the page says how many they are.
- The change of a category is an amount with the word "more" or "less", not a percentage. A percentage has no meaning for a category that is new and exaggerates small amounts.
- A share between 0 and 1 percent is shown as "less than 1%", and one between 99 and 100 percent as "more than 99%".
- The chart is made with HTML and CSS. Income is outlined and expense is filled, because the two colors look alike to some color-blind users. A table below the chart has the exact numbers and the links to the months.

## Consequences

- The current month is not complete, so the average and the comparison come out too low until it ends. The page says so.
- On narrow screens the chart shows the numbers of the months instead of their names.
- Shares are rounded one by one, so their sum can differ a little from 100.
