import type { DebtTotals as Totals } from "@plms/shared/finance/debts";
import messages from "@plms/shared/messages";
import { card } from "@/shared/components/styles";
import { Money } from "./money";

const t = messages.debts;
const TOTALS = ["owedToUser", "owedByUser"] as const;

/** One card for each currency, because currencies are never added. */
export function DebtTotals({ totals }: { totals: Totals[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {totals.map((item) => (
        <li key={item.currency} className={card}>
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-4 p-4">
            {TOTALS.map((key) => (
              <div key={key}>
                <dt className="text-sm text-subtle">{t[key]}</dt>
                <dd>
                  <Money
                    amount={item[key]}
                    currency={item.currency}
                    className="text-lg font-bold"
                  />
                </dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}
