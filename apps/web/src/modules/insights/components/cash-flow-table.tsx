import messages from "@plms/shared/messages";
import { formatMonth, fromIsoDate } from "@plms/shared/calendar/jalali";
import { formatAmount } from "@plms/shared/finance/money";
import type { Currency } from "@plms/shared/finance/types";
import { figuresOf, type MonthForecast } from "@plms/shared/insights/cash-flow";

const t = messages.insights;

const LABELS = {
  income: messages.overview.income,
  expense: messages.overview.expense,
  net: messages.overview.net,
  debtIn: t.debtIn,
  debtOut: t.debtOut,
  exchanged: t.exchanged,
  balance: t.endBalance,
};

interface CashFlowTableProps {
  months: MonthForecast[];
  currency: Currency;
}

/**
 * On a phone each month is a block with a label on every amount. The roles
 * keep it a table there, because browsers drop them with another display.
 */
export function CashFlowTable({ months, currency }: CashFlowTableProps) {
  const figures = figuresOf(months);

  return (
    <div className="overflow-x-auto">
      <table
        role="table"
        className="block w-full text-sm tabular-nums md:table"
      >
        <caption className="block pb-2 text-start text-subtle md:table-caption">
          {messages.reports.amountsIn} {messages.currency[currency]}
        </caption>
        <thead role="rowgroup" className="hidden md:table-header-group">
          <tr role="row" className="border-b border-border text-subtle">
            <th
              role="columnheader"
              scope="col"
              className="py-2 text-start font-medium"
            >
              {messages.calendar.month}
            </th>
            {figures.map((key) => (
              <th
                key={key}
                role="columnheader"
                scope="col"
                className="py-2 ps-3 text-end font-medium"
              >
                {LABELS[key]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block md:table-row-group">
          {months.map((month) => (
            <tr
              key={month.from}
              role="row"
              className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-border py-4 last:border-b-0 md:table-row"
            >
              <th
                role="rowheader"
                scope="row"
                className="col-span-2 text-start font-bold md:py-3 md:font-medium"
              >
                {formatMonth(fromIsoDate(month.from))}
              </th>
              {figures.map((key) => (
                <td
                  key={key}
                  role="cell"
                  className={`flex flex-col items-start whitespace-nowrap md:table-cell md:ps-3 md:text-end ${
                    key === "balance" ? "col-span-2 font-bold" : ""
                  }`}
                >
                  <span className="text-xs font-normal text-subtle md:hidden">
                    {LABELS[key]}
                  </span>
                  <bdi dir="ltr">{formatAmount(month[key], currency)}</bdi>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
