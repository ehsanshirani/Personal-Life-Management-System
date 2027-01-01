import "server-only";
import {
  buildAgenda,
  filterAgenda,
  type AgendaDay,
  type AgendaKind,
} from "@plms/shared/agenda/agenda";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import type { Task } from "@plms/shared/tasks/types";
import { getEvents } from "@/modules/events/queries";
import { getPlanned, getPlannedDue } from "@/modules/finance/queries";
import { getTasks } from "@/modules/tasks/queries";

/** The most that the API returns at once. */
const PAGE_SIZE = 200;

interface AgendaQuery {
  /** At most one year. */
  from: IsoDate;
  to: IsoDate;
  kinds: AgendaKind[];
  today: IsoDate;
}

/** Everything of these kinds in the range, by day. */
export async function getAgenda({
  from,
  to,
  kinds,
  today,
}: AgendaQuery): Promise<AgendaDay[]> {
  const [events, tasks, planned, due] = await Promise.all([
    getEvents({ from, to }),
    getAllTasks({ today, dueFrom: from, dueTo: to }),
    getPlanned(),
    getPlannedDue({ from, to }),
  ]);
  return filterAgenda(
    buildAgenda({ ...events, tasks, planned, due, from, to }),
    kinds,
  );
}

async function getAllTasks(range: {
  today: IsoDate;
  dueFrom: IsoDate;
  dueTo: IsoDate;
}): Promise<Task[]> {
  const getPage = (offset: number) =>
    getTasks({ view: "open", ...range, limit: PAGE_SIZE, offset });
  const first = await getPage(0);
  const rest = await Promise.all(
    Array.from({ length: Math.ceil(first.total / PAGE_SIZE) - 1 }, (_, index) =>
      getPage((index + 1) * PAGE_SIZE),
    ),
  );
  return [first, ...rest].flatMap(({ items }) => items);
}
