import "server-only";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import type { MonthReport } from "@plms/shared/finance/reports";
import { apiGet } from "@/shared/api";

/** Jalali months, oldest first. The last one contains the date `until`. */
export const getMonthlyReport = (query: { until: IsoDate; months: number }) =>
  apiGet<MonthReport[]>("/finance/reports/monthly", query);
