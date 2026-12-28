import messages from "@plms/shared/messages";
import {
  compareExpenses,
  formatShare,
  type CurrencyMonth,
} from "@plms/shared/finance/reports";
import type { Currency } from "@plms/shared/finance/types";
import { Money } from "./money";

const t = messages.reports;

interface ExpenseBreakdownProps {
  current: CurrencyMonth;
  previous: CurrencyMonth;
  currency: Currency;
}

/** Expenses of a month by category, compared with the month before. */
export function ExpenseBreakdown({
  current,
  previous,
  currency,
}: ExpenseBreakdownProps) {
  const items = compareExpenses(current, previous);
  if (items.length === 0) return <p className="text-subtle">{t.emptyMonth}</p>;

  return (
    <>
      <div className="mb-4">
        <p className="text-sm text-subtle">{t.total}</p>
        <Money
          amount={current.expense}
          currency={currency}
          className="text-xl font-bold"
        />
        <p className="text-sm text-subtle">
          <Change
            current={current.expense}
            previous={previous.expense}
            currency={currency}
          />
        </p>
      </div>
      <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2">
        {items.map((item) => (
          <li key={item.id}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="wrap-anywhere">
                {item.name ?? messages.transactions.uncategorized}
              </span>
              <Money amount={item.current} currency={currency} />
            </div>
            <div aria-hidden className="my-1 h-1.5 rounded-full bg-muted">
              <div
                style={{
                  width: `${(item.current / Math.max(current.expense, 1)) * 100}%`,
                }}
                className="h-full rounded-full bg-expense"
              />
            </div>
            <p className="text-sm text-subtle">
              {formatShare(item.current, current.expense)} {t.ofExpenses}
              {" \u00b7 "}
              <Change
                current={item.current}
                previous={item.previous}
                currency={currency}
              />
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

function Change({
  current,
  previous,
  currency,
}: {
  current: number;
  previous: number;
  currency: Currency;
}) {
  if (previous === 0) return t.noPrevious;
  if (current === previous) return t.same;
  return (
    <>
      <Money amount={Math.abs(current - previous)} currency={currency} />{" "}
      {current > previous ? t.more : t.less}
    </>
  );
}
