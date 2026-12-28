import "server-only";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import type { Budget } from "@plms/shared/finance/budgets";
import { apiGet } from "@/shared/api";

/** The limits that hold in a month, given as its first and last day. */
export const getBudgets = (month: { from: IsoDate; to: IsoDate }) =>
  apiGet<Budget[]>("/finance/budgets", month);
