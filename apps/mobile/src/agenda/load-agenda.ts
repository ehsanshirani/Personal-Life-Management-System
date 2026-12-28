import { buildAgenda } from "@plms/shared/agenda/agenda";
import { addDays } from "@plms/shared/calendar/calendar-system";
import { TIME_ZONE, today } from "@plms/shared/calendar/jalali";
import type { EventRange } from "@plms/shared/events/types";
import type {
  PlannedDue,
  PlannedTransaction,
} from "@plms/shared/finance/planned";
import type { Account } from "@plms/shared/finance/types";
import type { TaskPage } from "@plms/shared/tasks/types";
import type { Api } from "@/api/client";

const DAYS = 30;
const MAX_TASKS = 200;

export async function loadAgenda(api: Api) {
  const date = today();
  const range = { from: date, to: addDays(date, DAYS - 1) };
  const [events, tasks, planned, due, accounts] = await Promise.all([
    api.get<EventRange>("/events", { ...range, timeZone: TIME_ZONE }),
    api.get<TaskPage>("/tasks", {
      view: "open",
      today: date,
      dueFrom: range.from,
      dueTo: range.to,
      limit: MAX_TASKS,
    }),
    api.get<PlannedTransaction[]>("/finance/planned"),
    api.get<PlannedDue[]>("/finance/planned/due", range),
    api.get<Account[]>("/finance/accounts"),
  ]);
  const days = buildAgenda({
    ...events,
    ...range,
    tasks: tasks.items,
    planned,
    due,
  });
  const hiddenTasks = tasks.total - tasks.items.length;
  return { date, days, accounts, hiddenTasks };
}
