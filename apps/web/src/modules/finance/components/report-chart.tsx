import messages from "@plms/shared/messages";
import { formatMonth, fromIsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import { toAmountInput } from "@plms/shared/finance/money";
import { axisTicks, type CurrencyMonth } from "@plms/shared/finance/reports";
import type { Currency } from "@plms/shared/finance/types";
import { ChartLegend } from "@/shared/components/chart-legend";
import { ColumnChart } from "@/shared/components/column-chart";
import { Money } from "./money";

/** Filled and outlined, so that the two are not told apart by color alone. */
const SERIES = [
  { key: "income", fill: "border-income bg-income/20" },
  { key: "expense", fill: "border-expense bg-expense" },
] as const;

const tickFormat = new Intl.NumberFormat("fa-IR", {
  notation: "compact",
  maximumSignificantDigits: 2,
});

interface ReportChartProps {
  months: CurrencyMonth[];
  currency: Currency;
}

/** The table has the exact numbers. */
export function ReportChart({ months, currency }: ReportChartProps) {
  return (
    <div>
      <ChartLegend
        items={SERIES.map(({ key, fill }) => ({
          key,
          fill,
          label: messages.overview[key],
        }))}
      />
      <ColumnChart
        label={messages.reports.chart}
        ticks={axisTicks(
          Math.max(
            ...months.flatMap(({ income, expense }) => [income, expense]),
          ),
        )}
        formatTick={(tick) =>
          tickFormat.format(Number(toAmountInput(tick, currency)))
        }
        axisWidth="w-16"
        columns={months.map((item) => {
          const month = fromIsoDate(item.from);
          return {
            key: item.from,
            bars: SERIES.map(({ key, fill }) => ({
              key,
              fill,
              value: item[key],
            })),
            label: (
              <>
                <span className="md:hidden">
                  {toPersianDigits(month.month)}
                </span>
                <span className="hidden md:inline">
                  {messages.calendar.months[month.month - 1]}
                </span>
              </>
            ),
            tooltip: (
              <>
                <p className="mb-1 font-bold">{formatMonth(month)}</p>
                {SERIES.map(({ key }) => (
                  <p key={key}>
                    <span className="text-subtle">
                      {messages.overview[key]}:
                    </span>{" "}
                    <Money amount={item[key]} currency={currency} />
                  </p>
                ))}
              </>
            ),
          };
        })}
      />
    </div>
  );
}
