import "server-only";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { apiGet } from "@/shared/api";
import type {
  PlannedDue,
  PlannedTransaction,
} from "@plms/shared/finance/planned";
import type {
  Account,
  Category,
  Summary,
  TransactionPage,
} from "@plms/shared/finance/types";

export const getAccounts = () => apiGet<Account[]>("/finance/accounts");

export const getCategories = () => apiGet<Category[]>("/finance/categories");

export const getSummary = (range: { from: IsoDate; to: IsoDate }) =>
  apiGet<Summary>("/finance/summary", range);

export const getPlanned = () =>
  apiGet<PlannedTransaction[]>("/finance/planned");

export const getPlannedDue = (range: { from: IsoDate; to: IsoDate }) =>
  apiGet<PlannedDue[]>("/finance/planned/due", range);

export const getTransactions = (query: {
  from?: IsoDate;
  to?: IsoDate;
  type?: string;
  accountId?: string;
  categoryId?: string;
  limit: number;
  offset?: number;
}) => apiGet<TransactionPage>("/finance/transactions", query);
