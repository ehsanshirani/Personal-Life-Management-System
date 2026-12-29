import { describe, expect, it } from "vitest";
import { parseSearchQuery, searchHref, type SearchQuery } from "./search-query";

describe("search query", () => {
  it("is empty by default", () => {
    expect(parseSearchQuery({})).toEqual({ q: "", kind: null });
  });

  it("ignores invalid values", () => {
    const nothing = { q: "", kind: null };
    expect(parseSearchQuery({ q: "x".repeat(101) })).toEqual(nothing);
    expect(parseSearchQuery({ q: ["a", "b"], kind: "gifts" })).toEqual(nothing);
  });

  it.each<SearchQuery>([
    { q: "50% & more", kind: null },
    { q: "\u06a9\u0627\u0631 #1", kind: "tasks" },
  ])("survives a round trip through the URL", (query) => {
    const { searchParams } = new URL(searchHref(query), "http://web");
    expect(parseSearchQuery(Object.fromEntries(searchParams))).toEqual(query);
  });
});
