import "server-only";
import { TIME_ZONE, type IsoDate } from "@plms/shared/calendar/jalali";
import type { CurrencyForecast } from "@plms/shared/insights/cash-flow";
import type { TaskInsights } from "@plms/shared/insights/task-weeks";
import { apiGet } from "@/shared/api";

/** The last week contains the date `until`. */
export const getTaskInsights = (query: { until: IsoDate; weeks: number }) =>
  apiGet<TaskInsights>("/insights/tasks", { ...query, timeZone: TIME_ZONE });

/** Jalali months. The first one contains the date `from`. */
export const getCashFlow = (query: { from: IsoDate; months: number }) =>
  apiGet<CurrencyForecast[]>("/insights/cash-flow", query);
