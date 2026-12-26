import { TRANSACTION_TYPES, type TransactionType } from "./types";
import {
  monthKey,
  parseMonthKey,
  type JalaliMonth,
} from "@/modules/calendar/jalali";

export interface TransactionFilter {
  /** null means every month. */
  month: JalaliMonth | null;
  type?: TransactionType;
  accountId?: string;
  categoryId?: string;
  page: number;
}

export type SearchParams = Record<string, string | string[] | undefined>;

const ALL_MONTHS = "all";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Ignores values that are not valid, so an edited URL never breaks the page. */
export function parseTransactionFilter(
  params: SearchParams,
  currentMonth: JalaliMonth,
): TransactionFilter {
  const read = (key: string) => {
    const value = params[key];
    return typeof value === "string" ? value : undefined;
  };
  const readId = (key: string) => {
    const value = read(key);
    return value && UUID.test(value) ? value : undefined;
  };
  const page = Number(read("page"));

  return {
    month:
      read("month") === ALL_MONTHS
        ? null
        : (parseMonthKey(read("month")) ?? currentMonth),
    type: TRANSACTION_TYPES.find((type) => type === read("type")),
    accountId: readId("accountId"),
    categoryId: readId("categoryId"),
    page: Number.isSafeInteger(page) && page > 0 && page < 100_000 ? page : 1,
  };
}

export function transactionsHref(filter: TransactionFilter): string {
  const params = new URLSearchParams({
    month: filter.month ? monthKey(filter.month) : ALL_MONTHS,
  });
  if (filter.type) params.set("type", filter.type);
  if (filter.accountId) params.set("accountId", filter.accountId);
  if (filter.categoryId) params.set("categoryId", filter.categoryId);
  if (filter.page > 1) params.set("page", String(filter.page));
  return `/finance/transactions?${params}`;
}
