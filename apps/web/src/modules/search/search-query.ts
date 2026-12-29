import { SEARCH_KINDS, type SearchKind } from "@plms/shared/search/types";

/** The limit of the API. */
export const MAX_QUERY_LENGTH = 100;

export interface SearchQuery {
  q: string;
  /** Null for a few results of every kind. */
  kind: SearchKind | null;
}

/** Ignores values that are not valid, so an edited URL never breaks the page. */
export function parseSearchQuery(
  params: Record<string, string | string[] | undefined>,
): SearchQuery {
  const q = typeof params.q === "string" ? params.q.trim() : "";
  return {
    q: q.length <= MAX_QUERY_LENGTH ? q : "",
    kind: SEARCH_KINDS.find((kind) => kind === params.kind) ?? null,
  };
}

export function searchHref({ q, kind }: SearchQuery): string {
  const params = new URLSearchParams({ q });
  if (kind) params.set("kind", kind);
  return `/search?${params}`;
}
