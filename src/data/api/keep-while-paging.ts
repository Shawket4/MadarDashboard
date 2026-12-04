import { hashKey, type QueryKey } from "@tanstack/react-query";

/** The paging params of a `page` / `per_page` endpoint. */
const PAGED_BY_PAGE = ["page", "per_page"] as const;
/** The paging params of a `limit` / `offset` endpoint. */
export const PAGED_BY_OFFSET = ["limit", "offset"] as const;

/** The key with its paging params dropped: two keys that differ only by them are the same list. */
const listKey = (key: QueryKey, by: readonly string[]): string =>
  hashKey(
    key.map((part) =>
      part && typeof part === "object" && !Array.isArray(part) ? { ...part, ...Object.fromEntries(by.map((k) => [k, undefined])) } : part,
    ),
  );

/**
 * `placeholderData` for a paged list: while ONLY the page (or the rows per
 * page) changes, the previous result stays as placeholder, so whatever is
 * computed over the whole filtered set (KPIs, totals, the pager) stays on
 * screen. A filter or scope change gets no placeholder, so the page shows its
 * skeletons. Either way the rows are not the requested ones yet: draw the
 * table with `loading={isLoading || isPlaceholderData}`.
 *
 *   const params = { ...filters, page, per_page };
 *   useListOrders(params, { query: { placeholderData: keepWhilePaging(getListOrdersQueryKey(params)) } });
 *
 * A `limit` / `offset` endpoint pages by those instead:
 * `keepWhilePaging(key, PAGED_BY_OFFSET)`; a list that holds a window from
 * the newest (`useRowWindow`) by its `limit`: `keepWhilePaging(key, "limit")`.
 */
export function keepWhilePaging(current: QueryKey, by: string | readonly string[] = PAGED_BY_PAGE) {
  const keys = typeof by === "string" ? [by] : by;
  const want = listKey(current, keys);
  return <T>(previous: T | undefined, previousQuery?: { queryKey: QueryKey }): T | undefined =>
    previousQuery && listKey(previousQuery.queryKey, keys) === want ? previous : undefined;
}
