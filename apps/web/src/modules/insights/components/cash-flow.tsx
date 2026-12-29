import Link from "next/link";
import messages from "@plms/shared/messages";
import { formatMonth, fromIsoDate } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import {
  lowestMonth,
  type CurrencyForecast,
  type MonthForecast,
} from "@plms/shared/insights/cash-flow";
import { CURRENCIES } from "@plms/shared/finance/types";
import { Money } from "@/modules/finance/components/money";
import { card, primaryButton } from "@/shared/components/styles";
import { CashFlowTable } from "./cash-flow-table";

const t = messages.insights;

const withMonth = (text: string, { from }: MonthForecast) =>
  text.replace("{month}", formatMonth(fromIsoDate(from)));

interface CashFlowProps {
  forecasts: CurrencyForecast[];
  monthCount: number;
}

export function CashFlow({ forecasts, monthCount }: CashFlowProps) {
  // Without plans the balance would only look as if it never changed.
  const planned = CURRENCIES.flatMap((currency) =>
    forecasts.filter(
      (forecast) => forecast.currency === currency && forecast.dueCount > 0,
    ),
  );
  if (planned.length === 0) {
    return (
      <div className={`${card} flex flex-col items-center gap-4 p-8`}>
        <p className="text-center text-subtle">
          {t.noPlans.replace("{count}", toPersianDigits(monthCount))}
        </p>
        <Link href="/finance/planned" className={primaryButton}>
          {messages.planned.title}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 text-sm text-subtle">
        <p>{t.forecastNote}</p>
        <p>{t.openOnly}</p>
      </div>
      {planned.map((forecast) => (
        <CurrencyCashFlow key={forecast.currency} forecast={forecast} />
      ))}
    </div>
  );
}

function CurrencyCashFlow({ forecast }: { forecast: CurrencyForecast }) {
  const { currency, balance, overdueCount, months } = forecast;
  const lowest = lowestMonth(months);
  const firstBelowZero = months.find((month) => month.balance < 0);
  const id = `forecast-${currency}`;

  return (
    <section aria-labelledby={id} className={`${card} flex flex-col gap-4 p-4`}>
      <h3 id={id} className="font-bold">
        {messages.currency[currency]}
      </h3>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="mb-1 text-sm text-subtle">{t.currentBalance}</dt>
          <dd>
            <Money
              amount={balance}
              currency={currency}
              className="text-xl font-bold"
            />
          </dd>
        </div>
        <div>
          <dt className="mb-1 text-sm text-subtle">{t.lowestBalance}</dt>
          <dd>
            <Money
              amount={lowest.balance}
              currency={currency}
              className="text-xl font-bold"
            />
            <p className="text-sm text-subtle">
              {withMonth(t.atEndOf, lowest)}
            </p>
          </dd>
        </div>
      </dl>
      {firstBelowZero && (
        <p className="rounded-lg border border-danger p-3 text-sm font-medium text-danger">
          {withMonth(t.belowZero, firstBelowZero)}
        </p>
      )}
      {overdueCount > 0 && (
        <p className="text-sm">
          {t.overdueCounted.replace("{count}", toPersianDigits(overdueCount))}
        </p>
      )}
      <CashFlowTable months={months} currency={currency} />
    </section>
  );
}
