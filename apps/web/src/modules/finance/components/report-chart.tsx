import messages from "@plms/shared/messages";
import { formatMonth, fromIsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import { toAmountInput } from "@plms/shared/finance/money";
import { axisTicks, type CurrencyMonth } from "@plms/shared/finance/reports";
import type { Currency } from "@plms/shared/finance/types";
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

/** Time runs from right to left, like the text. The table has the exact numbers. */
export function ReportChart({ months, currency }: ReportChartProps) {
  const ticks = axisTicks(
    Math.max(...months.flatMap(({ income, expense }) => [income, expense])),
  );
  const top = ticks[ticks.length - 1];
  const percent = (amount: number) => `${(amount / top) * 100}%`;

  return (
    <div>
      <ul className="mb-6 flex gap-4 text-sm">
        {SERIES.map(({ key, fill }) => (
          <li key={key} className="flex items-center gap-2">
            <span
              aria-hidden
              className={`size-3 rounded-sm border-2 forced-color-adjust-none ${fill}`}
            />
            {messages.overview[key]}
          </li>
        ))}
      </ul>
      <div
        role="img"
        aria-label={messages.reports.chart}
        className="flex gap-2 text-xs text-subtle"
      >
        <div className="relative h-48 w-16 shrink-0">
          {ticks.map((tick) => (
            <span
              key={tick}
              style={{ bottom: percent(tick) }}
              className="absolute end-0 translate-y-1/2 whitespace-nowrap"
            >
              {tickFormat.format(Number(toAmountInput(tick, currency)))}
            </span>
          ))}
        </div>
        <div className="relative flex min-w-0 grow">
          <div className="absolute inset-x-0 top-0 h-48">
            {ticks.map((tick) => (
              <div
                key={tick}
                style={{ bottom: percent(tick) }}
                className="absolute inset-x-0 border-b border-border"
              />
            ))}
          </div>
          {months.map((item, index) => {
            const month = fromIsoDate(item.from);
            return (
              <div key={item.from} className="group relative min-w-0 flex-1">
                <div className="flex h-48 items-end justify-center gap-0.5 px-px group-hover:bg-muted/60">
                  {SERIES.map(({ key, fill }) => (
                    <div
                      key={key}
                      style={{ height: percent(item[key]) }}
                      className={`max-w-6 flex-1 rounded-t forced-color-adjust-none ${
                        item[key] > 0 ? `border-2 border-b-0 ${fill}` : ""
                      }`}
                    />
                  ))}
                </div>
                <p className="pt-2 text-center">
                  <span className="md:hidden">
                    {toPersianDigits(month.month)}
                  </span>
                  <span className="hidden md:inline">
                    {messages.calendar.months[month.month - 1]}
                  </span>
                </p>
                {/* Opens to the side with more room, so that a phone never scrolls. */}
                <div
                  className={`invisible absolute bottom-full z-10 mb-1 w-max rounded-lg border border-border bg-surface p-2 text-foreground group-hover:visible ${
                    index < months.length / 3 ? "start-0" : "end-0"
                  }`}
                >
                  <p className="mb-1 font-bold">{formatMonth(month)}</p>
                  {SERIES.map(({ key }) => (
                    <p key={key}>
                      <span className="text-subtle">
                        {messages.overview[key]}:
                      </span>{" "}
                      <Money amount={item[key]} currency={currency} />
                    </p>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
