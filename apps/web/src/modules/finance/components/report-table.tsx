import Link from "next/link";
import messages from "@plms/shared/messages";
import {
  formatMonth,
  fromIsoDate,
  monthKey,
} from "@plms/shared/calendar/jalali";
import { formatAmount } from "@plms/shared/finance/money";
import type { CurrencyMonth } from "@plms/shared/finance/reports";
import type { Currency } from "@plms/shared/finance/types";

const COLUMNS = ["income", "expense", "net"] as const;

interface ReportTableProps {
  months: CurrencyMonth[];
  currency: Currency;
}

export function ReportTable({ months, currency }: ReportTableProps) {
  return (
    // Only amounts too long for a phone need to scroll, and only the table does.
    <div className="overflow-x-auto">
      <table className="w-full text-xs tabular-nums sm:text-sm">
        <caption className="pb-2 text-start text-subtle">
          {messages.reports.amountsIn} {messages.currency[currency]}
        </caption>
        <thead>
          <tr className="border-b border-border text-subtle">
            <th scope="col" className="py-2 text-start font-medium">
              {messages.calendar.month}
            </th>
            {COLUMNS.map((key) => (
              <th
                key={key}
                scope="col"
                className="py-2 ps-2 text-end font-medium"
              >
                {messages.overview[key]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {months.map((item) => {
            const month = fromIsoDate(item.from);
            return (
              <tr
                key={item.from}
                className="border-b border-border last:border-b-0"
              >
                <th scope="row" className="text-start font-medium">
                  <Link
                    href={`/finance?month=${monthKey(month)}`}
                    className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
                  >
                    {formatMonth(month)}
                  </Link>
                </th>
                {COLUMNS.map((key) => (
                  <td key={key} className="ps-2 text-end whitespace-nowrap">
                    <bdi dir="ltr">{formatAmount(item[key], currency)}</bdi>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
