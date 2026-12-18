import type { QueryClient } from "@tanstack/react-query";

import { branchPayoutRows, getBranchPayoutRowsQueryOptions, getBranchPayoutsQueryOptions } from "@/data/api/generated/api";
import type { BranchPayoutRowsParams, BranchPayoutsParams, PayoutRow } from "@/data/api/generated/models";
import { ALL_BRANCHES_ID } from "@/data/scope/use-scope";
import { EXPORT_REQUEST, fetchAllPages } from "@/lib/export-all";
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

/** The most pay-outs the rows endpoint answers per page (it clamps a larger ask). */
export const PAYOUT_ROWS_PAGE = 2000;

/**
 * Every pay-out of the scope, for the export, read a page at a time
 * (`limit` / `offset`, newest first): a page is never refused for size, so
 * the 5,000 the list on screen stops at never applies to the file. Ends on a
 * short page. `expected` is the report's `payout_rows`, for the progress.
 * A page that fails rejects the whole read: no file is better than a short
 * one.
 */
export async function fetchEveryPayout(branchId: string, range: Range, expected?: number): Promise<PayoutRow[]> {
  const seen = new Set<string>();
  const rows = await fetchAllPages(async (offset) => {
    const page = await branchPayoutRows(branchId, { ...payoutRowsParams(range), limit: PAYOUT_ROWS_PAGE, offset }, EXPORT_REQUEST);
    // A short page is the last; until it, never claim the end (a pay-out recorded mid-read moves the pages on).
    const total = page.length < PAYOUT_ROWS_PAGE ? offset + page.length : Math.max(expected ?? 0, offset + page.length + 1);
    return { rows: page, total };
  }, (r) => r.id);
  // A pay-out recorded mid-read shifts the pages by one: never twice in the file.
  return rows.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
}

/** Warm what the page reads on mount: the report at its day/week/month, and the list. */
export function prefetchPayouts(qc: QueryClient, branchId: string | null, range: Range, granularity: Granularity): void {
  const branch = branchId ?? ALL_BRANCHES_ID;
  void qc.prefetchQuery(getBranchPayoutsQueryOptions(branch, payoutsParams(range, granularity)));
  void qc.prefetchQuery(getBranchPayoutRowsQueryOptions(branch, payoutRowsParams(range)));
}
