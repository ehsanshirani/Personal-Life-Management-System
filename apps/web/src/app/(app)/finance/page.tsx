import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import messages from "@/messages/fa.json";
import {
  fromIsoDate,
  monthKey,
  monthRange,
  parseMonthKey,
  today,
} from "@/modules/calendar/jalali";
import { MonthNav } from "@/modules/calendar/month-nav";
import { Money } from "@/modules/finance/components/money";
import { TransactionList } from "@/modules/finance/components/transaction-list";
import {
  getAccounts,
  getCategories,
  getSummary,
  getTransactions,
} from "@/modules/finance/queries";
import { transactionsHref } from "@/modules/finance/transaction-filter";
import type { CurrencySummary } from "@/modules/finance/types";
import { PageFrame } from "@/shared/components/page-frame";
import { card, secondaryButton } from "@/shared/components/styles";

const t = messages.overview;
const RECENT_LIMIT = 5;

export const metadata: Metadata = { title: t.title };

export default function OverviewPage(props: PageProps<"/finance">) {
  return (
    <PageFrame title={t.title}>
      <Overview searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Overview({
  searchParams,
}: Pick<PageProps<"/finance">, "searchParams">) {
  const { month: key } = await searchParams;
  await io(); // "Today" must be read for each request.
  const date = today();
  const month =
    parseMonthKey(typeof key === "string" ? key : undefined) ??
    fromIsoDate(date);
  const range = monthRange(month);
  const [accounts, categories, summary, recent] = await Promise.all([
    getAccounts(),
    getCategories(),
    getSummary(range),
    getTransactions({ ...range, limit: RECENT_LIMIT }),
  ]);
  const openAccounts = accounts.filter((account) => !account.archived);

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="summary">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="summary" className="text-lg font-bold">
            {t.summary}
          </h2>
          <MonthNav
            month={month}
            href={(target) => `/finance?month=${monthKey(target)}`}
          />
        </div>
        {summary.currencies.length === 0 ? (
          <p className={`${card} p-8 text-center text-subtle`}>
            {t.emptySummary}
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {summary.currencies.map((item) => (
              <CurrencyCard key={item.currency} summary={item} />
            ))}
          </div>
        )}
      </section>

      {openAccounts.length > 0 && (
        <section aria-labelledby="balances">
          <h2 id="balances" className="mb-3 text-lg font-bold">
            {t.balances}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {openAccounts.map((account) => (
              <li key={account.id} className={`${card} p-4`}>
                <p className="mb-1 text-sm text-subtle wrap-anywhere">
                  {account.name}
                </p>
                <Money
                  amount={account.balance}
                  currency={account.currency}
                  className="text-lg font-bold"
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="recent">
        <h2 id="recent" className="mb-3 text-lg font-bold">
          {t.recent}
        </h2>
        <TransactionList
          transactions={recent.items}
          accounts={accounts}
          categories={categories}
          today={date}
        />
        {recent.total > RECENT_LIMIT && (
          <Link
            href={transactionsHref({ month, page: 1 })}
            className={`${secondaryButton} mt-4`}
          >
            {t.allTransactions}
          </Link>
        )}
      </section>
    </div>
  );
}

function CurrencyCard({ summary }: { summary: CurrencySummary }) {
  const { currency, categories } = summary;
  return (
    <div className={card}>
      <dl className="grid gap-4 p-4 sm:grid-cols-3">
        {(["income", "expense", "net"] as const).map((key) => (
          <div key={key}>
            <dt className="mb-1 text-sm text-subtle">{t[key]}</dt>
            <dd>
              <Money
                amount={summary[key]}
                currency={currency}
                className={`text-xl font-bold ${key === "income" ? "text-income" : key === "expense" ? "text-expense" : ""}`}
              />
            </dd>
          </div>
        ))}
      </dl>
      <div className="border-t border-border p-4">
        <h3 className="mb-2 text-sm font-medium text-subtle">{t.byCategory}</h3>
        <ul className="grid gap-x-10 gap-y-2 md:grid-cols-2">
          {categories.map((category) => (
            <li
              key={`${category.kind}-${category.id}`}
              className="flex items-baseline justify-between gap-4"
            >
              <span className="wrap-anywhere">
                {category.name ?? messages.transactions.uncategorized}{" "}
                <span className="text-sm text-subtle">
                  ({messages.categories[category.kind]})
                </span>
              </span>
              <Money amount={category.total} currency={currency} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
