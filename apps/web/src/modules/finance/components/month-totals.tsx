import messages from "@plms/shared/messages";
import type { CurrencySummary } from "@plms/shared/finance/types";
import { Money } from "./money";

const TOTALS = [
  { key: "income", color: "text-income" },
  { key: "expense", color: "text-expense" },
  { key: "net", color: "" },
] as const;

export function MonthTotals({ summary }: { summary: CurrencySummary }) {
  return (
    <dl className="grid gap-4 p-4 sm:grid-cols-3">
      {TOTALS.map(({ key, color }) => (
        <div key={key}>
          <dt className="mb-1 text-sm text-subtle">{messages.overview[key]}</dt>
          <dd>
            <Money
              amount={summary[key]}
              currency={summary.currency}
              className={`text-xl font-bold ${color}`}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}
