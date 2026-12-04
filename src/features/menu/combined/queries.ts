import type { QueryClient } from "@tanstack/react-query";

import {
  getGetMyAuthzQueryOptions,
  getListBranchesQueryOptions,
  getListCategoriesQueryOptions,
  getListCategoryImagesQueryOptions,
  getListCombinedCategoriesQueryKey,
  getListCombinedCategoriesQueryOptions,
  getListMenuItemsQueryOptions,
} from "@/data/api/generated/api";
import type { CombinedCategory } from "@/data/api/generated/models";
import { queryClient } from "@/data/api/query";
import type { PrefetchCtx } from "@/lib/route-prefetch";

/**
 * Every combined category of the organisation, the organisation's own and
 * each branch's: one list, one cache entry, whatever branch the page is on.
 */
export const combinedListParams = (orgId: string | null) => ({ org_id: orgId ?? "" });

/**
 * After a write: the list, and nothing else. A combined category is a POS
 * shortcut, so the menu, the public menu and every report stay as they were.
 */
export const invalidateCombined = () =>
  queryClient.invalidateQueries({
    predicate: (q) => {
      const k = q.queryKey[0];
      return typeof k === "string" && k.startsWith("/combined-categories");
    },
  });

/** The server's answer to a reorder (the whole list) goes straight into the cache. */
export const setCombinedList = (orgId: string, list: CombinedCategory[]) =>
  queryClient.setQueryData(getListCombinedCategoriesQueryKey(combinedListParams(orgId)), list);

/** Sidebar/palette intent: warm Menu › Combined categories as the page will open it. */
export function prefetchCombinedCategories(qc: QueryClient, { orgId, branchId }: PrefetchCtx): void {
  if (!orgId) return;
  void qc.prefetchQuery(getListCombinedCategoriesQueryOptions(combinedListParams(orgId)));
  // What the till preview is worked out from, the pictures and the branch names.
  void qc.prefetchQuery(getListCategoriesQueryOptions({ org_id: orgId }));
  void qc.prefetchQuery(getListMenuItemsQueryOptions({ org_id: orgId }));
  void qc.prefetchQuery(getListCategoryImagesQueryOptions());
  void qc.prefetchQuery(getListBranchesQueryOptions({ org_id: orgId }));
  // A branch's setup is gated by what the person holds at that branch.
  if (branchId) void qc.prefetchQuery(getGetMyAuthzQueryOptions({ branch_id: branchId }));
}
