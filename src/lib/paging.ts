/**
 * How every paged list in the dashboard pages. The rule is madar-shared's
 * (`madar-paging`, the same Rust the Flutter dashboard runs through its
 * bridge); this module only calls it and keeps the one device preference:
 *
 * - rows per page are 10 / 25 / 50 / 100 / 200, default 25, the same on every
 *   list (tables and card grids alike);
 * - the choice is remembered on this device for EVERY list: choosing 50 once
 *   makes every list open at 50 (`localStorage`, nothing on the server);
 * - a route's `?size=` wins over the device's choice for that view, so a
 *   shared link and Back show the rows they showed.
 *
 * Exports, prefetchers of option lists, top-N widgets and `per_page: 1` count
 * probes are not lists: they keep their own sizes and never read this.
 */
import { useSyncExternalStore } from "react";

import { rules } from "@/lib/rules";
import { safeStorage } from "@/lib/safe-storage";

/** Everything a pager draws (madar-paging `View`). `window` holds page numbers, `0` for a gap. */
export interface PagingView {
  page: number;
  size: number;
  page_count: number | null;
  last_page: number;
  from: number;
  to: number;
  total: number | null;
  has_prev: boolean;
  has_next: boolean;
  window: number[];
}

/**
 * madar-web's paging exports. Typed here as well as in the package's own
 * `.d.ts` so this module compiles against a vendored package from before the
 * rule shipped (calling it there throws: vendor the release with madar-paging).
 */
interface PagingRules {
  paging_sizes(): Uint32Array;
  paging_default_size(): number;
  paging_normalize_size(requested: number): number;
  paging_resize(page: number, old_size: number, new_size: number): number;
  paging_go_to(typed: string, last_page: number): number | undefined;
  paging_view(page: number, size: number, total: number | null | undefined, shown: number, has_more: boolean, slots: number): PagingView;
  large_export_rows(): number;
  is_large_export(rows: number): boolean;
}
const paging = (): PagingRules => rules as unknown as PagingRules;

/** The rows-per-page choices. */
export const pageSizes = (): number[] => Array.from(paging().paging_sizes());

/** A stored or requested size as an allowed one (anything else is the default). */
export const normalizePageSize = (requested: unknown): number =>
  paging().paging_normalize_size(typeof requested === "number" ? requested : Number.NaN);

/** The page that keeps the first visible row on screen when the size changes. */
export const pageAfterResize = (page: number, oldSize: number, newSize: number): number =>
  paging().paging_resize(page, oldSize, newSize);

/** What was typed into "Go to page", clamped into `1..=lastPage`; `null` when it is not a whole number. */
export const goToPage = (typed: string, lastPage: number): number | null => paging().paging_go_to(typed, lastPage) ?? null;

/** Cells the numbered window uses on a wide screen: `1 2 [3] 4 5 … 50`. */
export const PAGER_SLOTS = 7;

export interface PagingQuery {
  /** 1-based; out of range is clamped. */
  page: number;
  size: number;
  /** Rows in the whole filtered list; omit when the list cannot know. With `hasMore`, only the rows loaded so far. */
  total?: number | null;
  /** Rows on this page (read when `total` is unknown). */
  shown?: number;
  /** Rows exist past what is counted. */
  hasMore?: boolean;
  slots?: number;
}

/** The pager for a list: the page clamped, the range, the numbered window. */
export const pagingView = (q: PagingQuery): PagingView =>
  paging().paging_view(q.page, q.size, q.total ?? undefined, q.shown ?? 0, q.hasMore ?? false, q.slots ?? PAGER_SLOTS);

/** Whether an export of `rows` rows is large: confirmed first, never refused. */
export const isLargeExport = (rows: number): boolean => paging().is_large_export(rows);

// ── The device's rows-per-page choice ────────────────────────────────────────

const KEY = "madar.list.pageSize";
const listeners = new Set<() => void>();

/** Rows per page on this device: the stored choice, or the default. */
export const getPageSize = (): number => {
  const raw = safeStorage.getItem(KEY);
  return normalizePageSize(raw === null ? Number.NaN : Number(raw));
};

/** Remember a rows-per-page choice for every list on this device. */
export const setPageSize = (size: number): void => {
  safeStorage.setItem(KEY, String(normalizePageSize(size)));
  listeners.forEach((l) => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The device's rows per page, re-rendering when it changes (any list, this tab). */
export const usePageSize = (): number => useSyncExternalStore(subscribe, getPageSize, getPageSize);

/**
 * Rows per page of a URL-bound list: its `?size=` when the link names one,
 * else the device's choice. The page's query and its sidebar prefetch both
 * build their request from this, so they ask for the same cache key.
 */
export const listPageSize = (values: object): number => {
  const size = (values as { size?: unknown }).size;
  return typeof size === "number" && size > 0 ? normalizePageSize(size) : getPageSize();
};

// ── Lists whose endpoint counts nothing (limit / offset, a bare array) ───────

/**
 * One page of a limit/offset endpoint that returns no total: ask for one row
 * more than the page, so the answer says whether a next page exists.
 *
 * `max` is the most rows the endpoint answers in one request (its own clamp),
 * where that is not above the largest page size: the extra row cannot be asked
 * for there, and `cutPage` reads a full page as "more may follow" instead.
 */
export const pageWindow = (page: number, size: number, max = Number.POSITIVE_INFINITY): { limit: number; offset: number } => ({
  limit: Math.min(size + 1, max),
  offset: (Math.max(1, page) - 1) * size,
});

/**
 * The page's rows out of a `pageWindow` answer, and whether more follow: the
 * extra row arrived. With the endpoint's `max` (as passed to `pageWindow`), a
 * page the clamp cut short of its extra row counts a FULL page as "more may
 * follow": the next page is then offered, and is empty when the list ended
 * exactly there (the pager shows 0 rows and Previous; no row is ever hidden).
 */
export const cutPage = <T,>(rows: readonly T[] | undefined, size: number, max = Number.POSITIVE_INFINITY): { rows: T[]; hasMore: boolean } => {
  const got = rows?.length ?? 0;
  return {
    rows: (rows ?? []).slice(0, size),
    hasMore: got > size || (size + 1 > max && got >= size),
  };
};
