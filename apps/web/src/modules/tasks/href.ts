import { areTagsValid } from "@plms/shared/notes/tags";
import type { TaskView } from "@plms/shared/tasks/types";

interface Options {
  /** Empty for every task. */
  tag?: string;
  page?: number;
}

export function tasksHref(
  view: TaskView,
  { tag = "", page = 1 }: Options = {},
): string {
  const params = new URLSearchParams({ view });
  if (tag) params.set("tag", tag);
  if (page > 1) params.set("page", String(page));
  return `/tasks?${params}`;
}

/** Ignores a value that is not valid, so an edited URL never breaks the page. */
export function parseTag(value: string | string[] | undefined): string {
  const tag = typeof value === "string" ? value.trim() : "";
  return areTagsValid([tag]) ? tag : "";
}
