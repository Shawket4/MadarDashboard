import type { QueryClient } from "@tanstack/react-query";

import {
  getOrderFlowLiveQueryOptions,
  getOrderFlowSpeedReportQueryOptions,
} from "@/data/api/generated/api";
import type { OrderFlowSpeedReportParams } from "@/data/api/generated/models";
import { cairoParts } from "@/lib/format";
import type { PrefetchCtx } from "@/lib/route-prefetch";

/** How often the live view asks again: waits and "late" move with the clock. */
export const ORDER_FLOW_REFRESH_MS = 15_000;

/**
 * ISO instant → the branch-local "YYYY-MM-DD" the speed report's params are
 * (the same rule the staff drinks report uses: never a slice of the UTC string).
 */
function localDate(iso: string): string {
  const { y, m, d } = cairoParts(iso);
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** The live view's request, built in ONE place for the page and the prefetch. */
export const orderFlowLiveParams = (branchId: string) => ({ branch_id: branchId });

/** The speed report's request: branch-local days; no branch = every branch the person may read. */
export function orderFlowSpeedParams(
  branchId: string | null,
  from: string | null,
  to: string | null,
): OrderFlowSpeedReportParams | null {
  if (!from || !to) return null;
  return { from: localDate(from), to: localDate(to), ...(branchId ? { branch_id: branchId } : {}) };
}

export function prefetchOrderFlowLive(qc: QueryClient, { branchId }: PrefetchCtx) {
  if (!branchId) return;
  void qc.prefetchQuery(getOrderFlowLiveQueryOptions(orderFlowLiveParams(branchId)));
}

export function prefetchOrderFlowSpeed(qc: QueryClient, { branchId, from, to }: PrefetchCtx) {
  const params = orderFlowSpeedParams(branchId, from, to);
  if (params) void qc.prefetchQuery(getOrderFlowSpeedReportQueryOptions(params));
}
