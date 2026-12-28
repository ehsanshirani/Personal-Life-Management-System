import { expect, it, vi } from "vitest";
import type { Api } from "./client";
import { loadPages, PAGE_SIZE } from "./load-pages";

it("joins the pages up to the limit in their order", async () => {
  const get = vi.fn(async (_path: string, query: { offset: number }) => ({
    items: [query.offset],
    total: 120,
  }));
  const api = { get } as unknown as Api;
  const query = { search: "milk" };
  expect(await loadPages(api, "/notes", query, 2 * PAGE_SIZE)).toEqual({
    items: [0, PAGE_SIZE],
    total: 120,
  });
  expect(get).toHaveBeenLastCalledWith("/notes", {
    ...query,
    limit: PAGE_SIZE,
    offset: PAGE_SIZE,
  });
});
