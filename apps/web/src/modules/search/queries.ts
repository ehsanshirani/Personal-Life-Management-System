import "server-only";
import { apiGet } from "@/shared/api";
import type { SearchResults } from "@plms/shared/search/types";

export const getSearchResults = (query: { q: string; limit: number }) =>
  apiGet<SearchResults>("/search", query);
