/**
 * Payables: the query params each page builds on mount, in ONE place, so the
 * route prefetch (`lib/prefetch/payables.ts`) warms exactly the page's keys.
 * No React here.
 */
import type { DocKind, DocStatus, ListSupplierDocsParams, PayState, ReportPurchasesParams } from "@/data/api/generated/models";
import { businessDate } from "@/lib/format";

/** Bills / Debit notes list: the tab's kind, the filters, the scope's branch. */
export function docsParams(kind: DocKind, f: { status: string; pay: string; supplier: string; q: string }, branchId: string | null): ListSupplierDocsParams {
  return {
    kind,
    ...(f.status !== "all" ? { status: f.status as DocStatus } : {}),
    ...(f.pay !== "all" ? { pay_state: f.pay as PayState } : {}),
    ...(f.supplier ? { supplier_id: f.supplier } : {}),
    ...(f.q ? { q: f.q } : {}),
    ...(branchId ? { branch_id: branchId } : {}),
    limit: 500,
  };
}

/** Reports › Purchasing: the period (this year to today when unset), branch and supplier. */
/** One param shape serves all six reports (from, to, branch_id, supplier_id). */
export function reportParams(f: { from: string; to: string; supplier: string }, branchId: string | null): ReportPurchasesParams & { from: string; to: string } {
  const from = f.from || `${businessDate().slice(0, 4)}-01-01`;
  const to = f.to || businessDate();
  return { from, to, ...(branchId ? { branch_id: branchId } : {}), ...(f.supplier ? { supplier_id: f.supplier } : {}) };
}
