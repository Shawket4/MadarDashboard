import { useCallback, useEffect, useState } from "react";

import type { UrlPaging } from "@/data/scope/use-list-filters";
import { normalizePageSize, pageAfterResize, pagingView, setPageSize, usePageSize, type PagingView } from "@/lib/paging";

/** A list's page (1-based) and rows per page, and how each changes. */
export interface Paging {
  page: number;
  size: number;
  setPage: (page: number) => void;
  /** Pick rows per page: remembered on this device for every list, and the first visible row stays on screen. */
  setSize: (size: number) => void;
}

/**
 * The page and rows per page of ONE list: the hook every paged list reads
 * (`DataTable` and `EditableCards` call it themselves for a list they page
 * client-side; a server-paged list calls it and hands it to them).
 *
 * - Rows per page is the device's one choice (`lib/paging`), unless the
 *   route's `?size=` names another for this view.
 * - The page lives in the URL when `url` is given (`pagingFrom(filters)`),
 *   else here, starting over whenever `resetKey` (the filters) changes.
 * - Picking a size remembers it for every list and moves to the page that
 *   holds the first row on screen (madar-paging's rule).
 * - Moving off page 1 writes the size beside the page, so a link to a page
 *   always shows the rows it showed.
 */
export function usePaging({ url, resetKey }: { url?: UrlPaging; resetKey?: unknown } = {}): Paging {
  const deviceSize = usePageSize();
  const [local, setLocal] = useState(1);
  const [lastKey, setLastKey] = useState(resetKey);
  if (!Object.is(lastKey, resetKey)) {
    setLastKey(resetKey);
    setLocal(1);
  }

  const size = url && url.size > 0 ? normalizePageSize(url.size) : deviceSize;
  const page = url ? url.page : local;
  const urlSet = url?.set;

  const setPage = useCallback(
    (next: number) => {
      if (urlSet) urlSet({ page: next, ...(next > 1 ? { size } : {}) });
      else setLocal(next);
    },
    [urlSet, size],
  );
  const setSize = useCallback(
    (next: number) => {
      const picked = normalizePageSize(next);
      const to = pageAfterResize(page, size, picked);
      setPageSize(picked);
      if (urlSet) urlSet({ page: to, size: picked });
      else setLocal(to);
    },
    [urlSet, page, size],
  );
  return { page, size, setPage, setSize };
}

/**
 * A list that holds a window of rows from the newest and pages them here
 * (its search and sort run over the rows it holds): the window starts at
 * `step` rows and widens a step each time the reader pages past it, up to the
 * endpoint's ceiling, and starts over whenever `resetKey` (the filters)
 * changes. `step` and `max` are fetch sizes, never the rows on a page.
 *
 * `more(held, fetching)` is `DataTable`'s `more`: rows exist past the window
 * when it came back full and the ceiling has not been reached.
 */
export function useRowWindow({ resetKey, step, max }: { resetKey: unknown; step: number; max: number }) {
  const [steps, setSteps] = useState(1);
  const [lastKey, setLastKey] = useState(resetKey);
  if (!Object.is(lastKey, resetKey)) {
    setLastKey(resetKey);
    setSteps(1);
  }
  const limit = Math.min(step * steps, max);
  return {
    limit,
    more: (held: number, fetching: boolean) => ({
      hasMore: held >= limit && limit < max,
      loading: fetching,
      onMore: () => setSteps((n) => n + 1),
    }),
  };
}

/**
 * The pager's view for a server-paged list that draws its own rows (a card
 * list, a matrix; `DataTable` and `EditableCards` do this themselves): what
 * the endpoint counted becomes the shared view, and a page past the end (rows
 * were deleted, an old link) is written back as the last real page once the
 * read has `settled`.
 */
export function usePagerView(
  paging: Paging,
  counted: { total?: number | null; shown?: number; hasMore?: boolean; settled: boolean },
): PagingView {
  const view = pagingView({ page: paging.page, size: paging.size, total: counted.total, shown: counted.shown, hasMore: counted.hasMore });
  const { setPage, page } = paging;
  const writeBack = counted.settled && counted.total != null && page !== view.page;
  useEffect(() => {
    if (writeBack) setPage(view.page);
  }, [writeBack, view.page, setPage]);
  return view;
}
