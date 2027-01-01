import { addDays } from "@plms/shared/calendar/calendar-system";
import {
  fromIsoDate,
  monthRange,
  TIME_ZONE,
  today,
} from "@plms/shared/calendar/jalali";
import type { EventRange } from "@plms/shared/events/types";
import { ownAccounts } from "@plms/shared/finance/accounts";
import { dueSoon, type PlannedTransaction } from "@plms/shared/finance/planned";
import type { Account, Category, Summary } from "@plms/shared/finance/types";
import type { ReminderList } from "@plms/shared/reminders/types";
import type { TaskPage } from "@plms/shared/tasks/types";
import type { Api } from "@/api/client";

const EVENT_DAYS = 7;
/** For each of overdue and today, so that one cannot hide the other. */
const TASK_LIMIT = 5;

export async function loadDashboard(api: Api) {
  const date = today();
  const tasks = (view: "overdue" | "today") =>
    api.get<TaskPage>("/tasks", { view, today: date, limit: TASK_LIMIT });
  const [
    reminders,
    planned,
    overdue,
    dueToday,
    events,
    accounts,
    categories,
    summary,
  ] = await Promise.all([
    api.get<ReminderList>("/reminders", { timeZone: TIME_ZONE }),
    api.get<PlannedTransaction[]>("/finance/planned"),
    tasks("overdue"),
    tasks("today"),
    api.get<EventRange>("/events", {
      from: date,
      to: addDays(date, EVENT_DAYS - 1),
      timeZone: TIME_ZONE,
    }),
    api.get<Account[]>("/finance/accounts"),
    api.get<Category[]>("/finance/categories"),
    api.get<Summary>("/finance/summary", monthRange(fromIsoDate(date))),
  ]);
  const items = [...overdue.items, ...dueToday.items];
  return {
    date,
    dueReminders: reminders.due,
    planned: dueSoon(planned, date),
    tasks: items,
    hiddenTasks: overdue.total + dueToday.total - items.length,
    events,
    hasAccounts: accounts.length > 0,
    /** Archived ones too, because a planned transaction can use one. */
    allAccounts: accounts,
    accounts: ownAccounts(accounts),
    categories,
    summary,
  };
}

export type DashboardData = Awaited<ReturnType<typeof loadDashboard>>;
