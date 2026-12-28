import type { Api } from "./client";

export const PAGE_SIZE = 50;

/** The first items of a list, as far as the user has asked for more. */
export async function loadPages<T>(
  api: Api,
  path: string,
  query: Record<string, string>,
  limit: number,
): Promise<{ items: T[]; total: number }> {
  const pages = await Promise.all(
    Array.from({ length: limit / PAGE_SIZE }, (_, index) =>
      api.get<{ items: T[]; total: number }>(path, {
        ...query,
        limit: PAGE_SIZE,
        offset: index * PAGE_SIZE,
      }),
    ),
  );
  return { items: pages.flatMap((page) => page.items), total: pages[0].total };
}
