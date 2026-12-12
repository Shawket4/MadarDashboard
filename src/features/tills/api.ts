/**
 * Tills API (TILLS_CONTRACT §2.2) on top of the orval-generated client.
 *
 * Till status/verification come typed from the spec. Only the reconciliation
 * statuses are still plain strings on the wire, so this module narrows those
 * for the close form and report, and re-exports the generated hooks under the
 * names the tills screens use. No hand-written requests live here.
 */
import type { UseQueryResult } from "@tanstack/react-query";

import {
  getGetTillReportQueryOptions,
  getListOpenTillsQueryOptions,
  getListTillsQueryKey,
  useClosePreview,
  useCloseTill as useCloseTillMutation,
  useDeleteTill as useDeleteTillMutation,
  useForceCloseTill as useForceCloseTillMutation,
  useGetCurrentTill,
  useGetOpenBillsNotice,
  useListOpenTills,
  useListTills as useListTillsQuery,
  useGetTillReport,
  useOpenTill as useOpenTillMutation,
  useAddCashMovement as useAddCashMovementMutation,
  useTillDeductions as useTillDeductionsQuery,
  useTillSummary as useTillSummaryQuery,
  useListSpotViews,
} from "@/data/api/generated/api";
import type {
  CloseTillPreview,
  DeductionLogRow,
  LastTillWarning,
  ListTillsParams as GenListTillsParams,
  OpenBillsNotice,
  ReconciliationInput as GenReconciliationInput,
  Till,
  TillReconciliationLine as GenTillReconciliationLine,
  TillReportResponse as GenTillReportResponse,
  TillStatus,
  TillSpotView,
  TillDrawerOpen,
} from "@/data/api/generated/models";
import { keepWhilePaging } from "@/data/api/keep-while-paging";
import { queryClient } from "@/data/api/query";

export type ReconciliationLineStatus = "checked" | "disagreed" | "unreviewed";

export type TillReconciliationLine = Omit<GenTillReconciliationLine, "status"> & { status: ReconciliationLineStatus };
export type TillReport = Omit<GenTillReportResponse, "reconciliation"> & { reconciliation: TillReconciliationLine[] };
export type ReconciliationInput = Omit<GenReconciliationInput, "status"> & { status: "checked" | "disagreed" };
export type ListTillsParams = Omit<GenListTillsParams, "status"> & { status?: TillStatus };
export type {
  CloseTillPreview,
  DeductionLogRow,
  LastTillWarning,
  OpenBillsNotice,
  Till,
  TillDrawerOpen,
  TillSpotView,
  TillStatus,
};

/** Every tills/reports query key starts with its URL (orval convention). */
const invalidateTills = () =>
  queryClient.invalidateQueries({
    predicate: (q) =>
      typeof q.queryKey[0] === "string" &&
      ((q.queryKey[0] as string).startsWith("/tills") || (q.queryKey[0] as string).startsWith("/reports")),
  });

/** Drop undefined/empty filters so the query key is stable. */
export function cleanParams(p: ListTillsParams): ListTillsParams | undefined {
  const out = Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && v !== "" && v !== false));
  return Object.keys(out).length ? (out as ListTillsParams) : undefined;
}

const invalidateOnSuccess = { mutation: { onSuccess: () => void invalidateTills() } };

/**
 * T3: tills at a branch, filtered (status, teller, device, flagged, range) and
 * paged by the server. While only `page` changes the previous page stays as
 * placeholder (`keepWhilePaging`), so the count and page total hold steady.
 */
export function useListTills(branchId: string | null | undefined, params: ListTillsParams = {}) {
  const clean = cleanParams(params);
  return useListTillsQuery(branchId ?? "", clean, {
    query: { enabled: !!branchId, placeholderData: keepWhilePaging(getListTillsQueryKey(branchId ?? "", clean)) },
  });
}

/** T4: every open till at the branch, newest first. */
export const openTillsQueryOptions = (branchId: string) => getListOpenTillsQueryOptions(branchId);

export function useOpenTills(branchId: string | null | undefined) {
  return useListOpenTills(branchId ?? "", { query: { enabled: !!branchId } });
}

/** T1: the signed-in person's pre-fill for opening a till here. */
export function useTillPreFill(branchId: string | null | undefined) {
  return useGetCurrentTill(branchId ?? "", undefined, { query: { enabled: !!branchId } });
}

/** T5: bills left open at the branch and how many count as old. */
export function useOpenBillsNotice(branchId: string | null | undefined) {
  return useGetOpenBillsNotice(branchId ?? "", { query: { enabled: !!branchId } });
}

/** T7: the till report with per-method reconciliation. */
export const tillReportQueryOptions = (id: string) => getGetTillReportQueryOptions(id);

export function useTillReport(id: string | null, enabled = true) {
  return useGetTillReport(id ?? "", { query: { enabled: !!id && enabled } }) as UseQueryResult<TillReport>;
}

/** T15: `/reports/tills/{id}/summary`. */
export function useTillSummary(id: string | null, enabled = true) {
  return useTillSummaryQuery(id ?? "", { query: { enabled: !!id && enabled } });
}

/** T16: `/reports/tills/{id}/deductions` — stock the till's orders consumed. */
export function useTillDeductions(id: string | null, enabled = true) {
  return useTillDeductionsQuery(id ?? "", { query: { enabled: !!id && enabled } });
}

/** T17: `/tills/{id}/spot-views` — who viewed the spot report, oldest first. */
export function useTillSpotViews(id: string | null, enabled = true) {
  return useListSpotViews(id ?? "", { query: { enabled: !!id && enabled } });
}

/** T8: what the close form reconciles. */
export function useCloseTillPreview(id: string | null, enabled = true) {
  return useClosePreview(id ?? "", { query: { enabled: !!id && enabled } });
}

export const useOpenTill = () => useOpenTillMutation(invalidateOnSuccess);
export const useCloseTill = () => useCloseTillMutation(invalidateOnSuccess);
export const useDeleteTill = () => useDeleteTillMutation(invalidateOnSuccess);
export const useAddCashMovement = () => useAddCashMovementMutation(invalidateOnSuccess);

/** T10: force close; the reason is optional. */
export function useForceCloseTill() {
  const m = useForceCloseTillMutation(invalidateOnSuccess);
  return {
    ...m,
    mutate: (v: { tillId: string; reason?: string | null }, opts?: Parameters<typeof m.mutate>[1]) =>
      m.mutate({ tillId: v.tillId, data: { reason: v.reason ?? null } }, opts),
  };
}
