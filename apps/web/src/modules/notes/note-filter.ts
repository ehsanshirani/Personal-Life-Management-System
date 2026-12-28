import { parsePage } from "@/shared/parse-page";

/** The limit of the API. */
export const MAX_SEARCH_LENGTH = 200;
const MAX_TAG_LENGTH = 50;

/** An empty search or tag means every note. */
export interface NoteFilter {
  search: string;
  tag: string;
  page: number;
}

/** Ignores values that are not valid, so an edited URL never breaks the page. */
export function parseNoteFilter(
  params: Record<string, string | string[] | undefined>,
): NoteFilter {
  const read = (key: string, maxLength: number) => {
    const value = params[key];
    const text = typeof value === "string" ? value.trim() : "";
    return text.length <= maxLength ? text : "";
  };
  return {
    search: read("search", MAX_SEARCH_LENGTH),
    tag: read("tag", MAX_TAG_LENGTH),
    page: parsePage(typeof params.page === "string" ? params.page : undefined),
  };
}

export function notesHref({ search, tag, page }: NoteFilter): string {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (tag) params.set("tag", tag);
  if (page > 1) params.set("page", String(page));
  return params.size > 0 ? `/notes?${params}` : "/notes";
}
