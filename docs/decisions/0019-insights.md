# ADR 0019: Insights

- Status: Accepted
- Date: 2026-12-29

## Context

The reports show what has happened to the money. The user also wants to see what is coming, and whether tasks get done. Both are easy to show in a way that says more than the data does.

## Decision

- The forecast uses only planned transactions ([ADR 0010](0010-planned-transactions.md)). It makes no guess from past spending, and the interface says so and never calls it certain.
- It starts from the current balance and adds the open due dates of up to 12 months. Due dates before today that are not settled are counted in the first month, and the page says how many.
- An account of type debt is not money of the user. Its balance is left out, and a planned transfer to or from it is a figure of its own, not an income or expense. A plan that only touches debt accounts changes nothing here.
- A transfer between two normal accounts of one currency is left out. Between two currencies it changes both balances, each with its own amount, and is shown as an exchange. So the figures of a month always explain its balance.
- The balance of an archived account is left out, as on the dashboard. Its plans still count, because a rent does not end with the account that paid it.
- Weeks go from Saturday to Friday. A task counts on the day it was completed in the user's time zone, and is late when that day is after its due date.
- The page shows counts, no scores and no percentages. The current week is outlined in the chart and named as not finished in the table.
- Coming months are a table without a chart: six rows and the lowest balance, named with its month, already answer the question. A balance below zero is also said in words.
- Everything is computed at each request. Nothing is stored that could become out of date.

## Consequences

- The balance is that of the end of each month. It can be lower on a day in between.
- The forecast is only as complete as the plans, so it is usually too high for a user who does not plan daily expenses.
- A planned transfer between an open and an archived account of one currency does not change the forecast.
- A recorded transaction with a future date is already in the current balance.
- A task that was reopened or deleted is no longer in the week in which it was completed.
