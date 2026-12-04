import type { QueryClient } from "@tanstack/react-query";

import { excludeItemsParam, readExcludedItems } from "@/components/app/exclude-items-control";
import { getBranchDeliverySalesQueryOptions, getListOrdersQueryOptions } from "@/data/api/generated/api";
import type { ListOrdersParams } from "@/data/api/generated/models";
import type { ListValues } from "@/data/scope/list-search";
import { ALL_BRANCHES_ID } from "@/data/scope/use-scope";
import { listPageSize } from "@/lib/paging";
import type { PrefetchCtx } from "@/lib/route-prefetch";
import { ordersSearch } from "./search";

type OrdersValues = ListValues<typeof ordersSearch.spec>;

/**
 * The orders list request, built in ONE place: the page reads it and the
 * sidebar prefetch warms it, so both always ask for the same cache key.
 */
export function ordersListParams(
  scope: { branchId: string | null; from: string | null; to: string | null },
  f: OrdersValues,
  excludedItems: string[],
  // Rows per page: the page passes its pager's; the prefetch reads the same rule (`?size=`, else the device's).
  size: number = listPageSize(f),
): ListOrdersParams {
  return {
    branch_id: scope.branchId ?? undefined,
    from: scope.from ?? undefined,
    to: scope.to ?? undefined,
    status: f.status === "all" ? undefined : f.status,
    payment_method: f.pay === "all" ? undefined : f.pay,
    teller_name: f.teller || undefined,
    waiter_name: f.waiter || undefined,
    order_type: f.type === "all" ? undefined : f.type,
    // Channel only narrows delivery orders; ignored unless Delivery is picked.
    channel: f.type === "delivery" && f.channel !== "all" ? f.channel : undefined,
    exclude_items: excludeItemsParam(excludedItems),
    till_id: f.till || undefined,
    page: f.page,
    per_page: size,
  };
}

/** The delivery KPIs' request: the same delivery_orders aggregate the dashboard reads. */
export const ordersDeliveryArgs = (scopeBranchId: string, from: string | null, to: string | null) =>
  [scopeBranchId, { from: from ?? undefined, to: to ?? undefined }] as const;

/** Sidebar/palette intent: warm the list and the delivery KPIs exactly as the page will open them. */
export function prefetchOrders(qc: QueryClient, { orgId, branchId, from, to, search }: PrefetchCtx): void {
  if (!branchId && !orgId) return;
  const f = ordersSearch.entryValues(branchId, search);
  void qc.prefetchQuery(getListOrdersQueryOptions(ordersListParams({ branchId, from, to }, f, readExcludedItems(orgId))));
  void qc.prefetchQuery(getBranchDeliverySalesQueryOptions(...ordersDeliveryArgs(branchId ?? ALL_BRANCHES_ID, from, to)));
}
