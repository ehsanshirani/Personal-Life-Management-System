import "server-only";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import { apiGet } from "@/shared/api";
import type { TaskPage, TaskTag, TaskView } from "@plms/shared/tasks/types";

export const getTasks = (query: {
  view: TaskView;
  today: IsoDate;
  dueFrom?: IsoDate;
  dueTo?: IsoDate;
  tag?: string;
  limit: number;
  offset?: number;
}) => apiGet<TaskPage>("/tasks", query);

export const getTaskTags = () => apiGet<TaskTag[]>("/tasks/tags");
