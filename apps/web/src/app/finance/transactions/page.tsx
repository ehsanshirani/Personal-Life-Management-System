import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import messages from "@/messages/fa.json";
import { fromIsoDate, monthRange, today } from "@/modules/calendar/jalali";
import { MonthNav } from "@/modules/calendar/month-nav";
import { TransactionFilters } from "@/modules/finance/components/transaction-filters";
import { TransactionList } from "@/modules/finance/components/transaction-list";
import {
  getAccounts,
  getCategories,
  getTransactions,
} from "@/modules/finance/queries";
import {
  parseTransactionFilter,
  transactionsHref,
} from "@/modules/finance/transaction-filter";
import { PageFrame } from "@/shared/components/page-frame";
import { quietButton, secondaryButton } from "@/shared/components/styles";
import { toPersianDigits } from "@/shared/digits";

const t = messages.transactions;
const PAGE_SIZE = 50;

export const metadata: Metadata = { title: t.title };

export default function TransactionsPage(
  props: PageProps<"/finance/transactions">,
) {
  return (
    <PageFrame title={t.title}>
      <Transactions searchParams={props.searchParams} />
    </PageFrame>
  );
}

async function Transactions({
  searchParams,
}: Pick<PageProps<"/finance/transactions">, "searchParams">) {
  const params = await searchParams;
  await io(); // "Today" must be read for each request.
  const date = today();
  const { year, month } = fromIsoDate(date);
  const currentMonth = { year, month };
  const filter = parseTransactionFilter(params, currentMonth);
  const [accounts, categories, transactions] = await Promise.all([
    getAccounts(),
    getCategories(),
    getTransactions({
      ...(filter.month && monthRange(filter.month)),
      type: filter.type,
      accountId: filter.accountId,
      categoryId: filter.categoryId,
      limit: PAGE_SIZE,
      offset: (filter.page - 1) * PAGE_SIZE,
    }),
  ]);
  const pageCount = Math.max(1, Math.ceil(transactions.total / PAGE_SIZE));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        {filter.month ? (
          <>
            <MonthNav
              month={filter.month}
              href={(target) =>
                transactionsHref({ ...filter, month: target, page: 1 })
              }
            />
            <Link
              href={transactionsHref({ ...filter, month: null, page: 1 })}
              className={quietButton}
            >
              {t.allMonths}
            </Link>
          </>
        ) : (
          <>
            <span className="font-bold">{t.allMonths}</span>
            <Link
              href={transactionsHref({
                ...filter,
                month: currentMonth,
                page: 1,
              })}
              className={quietButton}
            >
              {messages.calendar.currentMonth}
            </Link>
          </>
        )}
      </div>
      <TransactionFilters
        filter={filter}
        accounts={accounts}
        categories={categories}
      />
      <p role="status" className="text-sm text-subtle">
        {toPersianDigits(transactions.total)} {t.count}
      </p>
      <TransactionList
        transactions={transactions.items}
        accounts={accounts}
        categories={categories}
        today={date}
      />
      {(pageCount > 1 || filter.page > 1) && (
        <div className="flex items-center justify-center gap-4">
          {filter.page > 1 && (
            <Link
              href={transactionsHref({
                ...filter,
                page: Math.min(filter.page - 1, pageCount),
              })}
              className={secondaryButton}
            >
              {t.previousPage}
            </Link>
          )}
          <span>
            {t.page} {toPersianDigits(filter.page)}
          </span>
          {filter.page < pageCount && (
            <Link
              href={transactionsHref({ ...filter, page: filter.page + 1 })}
              className={secondaryButton}
            >
              {t.nextPage}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
