import type { TaskView } from "@plms/shared/tasks/types";

export function tasksHref(view: TaskView, page = 1): string {
  const params = new URLSearchParams({ view });
  if (page > 1) params.set("page", String(page));
  return `/tasks?${params}`;
}
