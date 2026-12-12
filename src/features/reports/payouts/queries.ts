import type { QueryClient } from "@tanstack/react-query";

import { getBranchPayoutRowsQueryOptions, getBranchPayoutsQueryOptions } from "@/data/api/generated/api";
import type { BranchPayoutRowsParams, BranchPayoutsParams } from "@/data/api/generated/models";
import { ALL_BRANCHES_ID } from "@/data/scope/use-scope";
import type { Granularity } from "./lib";

interface Range {
  from?: string | null;
  to?: string | null;
}

/** The report's request: the page and the sidebar's warm-up build it here, so they share one cache entry. */
export const payoutsParams = (range: Range, granularity: Granularity): BranchPayoutsParams => ({
  from: range.from ?? undefined,
  to: range.to ?? undefined,
  granularity,
});

/** The list's request (no granularity: the rows are the same by day, week or month). */
export const payoutRowsParams = (range: Range): BranchPayoutRowsParams => ({
  from: range.from ?? undefined,
  to: range.to ?? undefined,
});

/** Warm what the page reads on mount: the report at its day/week/month, and the list. */
export function prefetchPayouts(qc: QueryClient, branchId: string | null, range: Range, granularity: Granularity): void {
  const branch = branchId ?? ALL_BRANCHES_ID;
  void qc.prefetchQuery(getBranchPayoutsQueryOptions(branch, payoutsParams(range, granularity)));
  void qc.prefetchQuery(getBranchPayoutRowsQueryOptions(branch, payoutRowsParams(range)));
}
