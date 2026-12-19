import {
  getGetPurchasingSettingsQueryOptions,
  getListSupplierDocsQueryOptions,
  getListSuppliersQueryOptions,
  getReportInputVatQueryOptions,
  getReportMatchExceptionsQueryOptions,
  getReportOpenPosQueryOptions,
  getReportPpvQueryOptions,
  getReportPurchasesQueryOptions,
  getReportSupplierPerformanceQueryOptions,
} from "@/data/api/generated/api";
import { docsParams, reportParams } from "@/features/payables/queries";
import { payablesSearch, purchasingReportsSearch } from "@/features/payables/search";
import type { RoutePrefetchMap } from "@/lib/route-prefetch";

/**
 * Sidebar/palette intent prefetch for Suppliers and payables (Release D2): the
 * Payables page, Reports › Purchasing and Settings › Purchasing. Each entry
 * builds its params with the page's own helpers (`features/payables/queries.ts`).
 */
export const routes: RoutePrefetchMap = {
  "/inventory/payables": (qc, { orgId, branchId, search }) => {
    if (!orgId) return;
    const f = payablesSearch.entryValues(branchId, search);
    // Every tab's supplier picker.
    void qc.prefetchQuery(getListSuppliersQueryOptions(orgId));
    // The bills and debit-note tabs list on mount; the others read on demand.
    if (f.tab === "bills" || f.tab === "debitNotes") {
      void qc.prefetchQuery(getListSupplierDocsQueryOptions(orgId, docsParams(f.tab === "bills" ? "bill" : "debit_note", f, branchId)));
    }
  },
  "/reports/purchasing": (qc, { orgId, branchId, search }) => {
    if (!orgId) return;
    const f = purchasingReportsSearch.entryValues(branchId, search);
    const p = reportParams(f, branchId);
    switch (f.tab) {
      case "openPos": void qc.prefetchQuery(getReportOpenPosQueryOptions(orgId, p)); break;
      case "performance": void qc.prefetchQuery(getReportSupplierPerformanceQueryOptions(orgId, p)); break;
      case "ppv": void qc.prefetchQuery(getReportPpvQueryOptions(orgId, p)); break;
      case "matchExceptions": void qc.prefetchQuery(getReportMatchExceptionsQueryOptions(orgId, p)); break;
      case "inputVat": void qc.prefetchQuery(getReportInputVatQueryOptions(orgId, p)); break;
      default: void qc.prefetchQuery(getReportPurchasesQueryOptions(orgId, p));
    }
  },
  "/settings/purchasing": (qc, { orgId }) => {
    if (orgId) void qc.prefetchQuery(getGetPurchasingSettingsQueryOptions(orgId));
  },
};
