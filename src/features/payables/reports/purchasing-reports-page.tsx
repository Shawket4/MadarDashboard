/**
 * Reports > Purchasing: purchases by supplier, open orders and backorders,
 * supplier performance, price differences, match exceptions and input VAT.
 * Each is a table with the shared Export panel.
 */
import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";

import { DataTable } from "@/components/app/data-table";
import { DatePicker } from "@/components/app/date-picker";
import { EmptyState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Page, PageHeader } from "@/components/app/page";
import { PageTabsList, PageTabsTrigger } from "@/components/app/page-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import {
  useReportInputVat, useReportMatchExceptions, useReportOpenPos, useReportPpv, useReportPurchases, useReportSupplierPerformance,
} from "@/data/api/generated/api";
import type { MatchWarning } from "@/data/api/generated/models";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useScope } from "@/data/scope/use-scope";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { exportFile, toastExportError, type ExcelColumn, type ExcelSheet } from "@/lib/excel";
import { businessDate, fmtDate, fmtMoney, fmtNumber } from "@/lib/format";
import { fmtBp, warningSentence } from "../lib";
import { purchasingReportsSearch } from "../search";

type Tab = "bySupplier" | "openPos" | "performance" | "ppv" | "matchExceptions" | "inputVat";

interface Spec<R> {
  rows: R[] | undefined;
  loading: boolean;
  error: unknown;
  retry: () => void;
  title: string;
  columns: { key: string; header: string; cell: (r: R) => ReactNode; plain: (r: R) => string | number | null; type?: "text" | "money" | "number" | "integer"; numeric?: boolean }[];
  /** A stable key per row (DataTable's getRowId takes the row only). */
  rowId: (r: R) => string;
}

function ReportTable<R>({ spec, logoUrl }: { spec: Spec<R>; logoUrl?: string }) {
  const { t } = useTranslation();
  const columns = useMemo<ColumnDef<R>[]>(() => spec.columns.map((c) => ({
    id: c.key, header: c.header, meta: { label: c.header, numeric: c.numeric }, cell: ({ row }) => c.cell(row.original),
  })), [spec.columns]);
  const rows = spec.rows ?? [];
  const onExport = async (pick: { sheet?: number }) => {
    const cols: ExcelColumn<R>[] = spec.columns.map((c) => ({ header: c.header, accessor: c.plain, type: c.type ?? "text", width: 18 }));
    try {
      await exportFile({ filename: `Madar-${spec.title.replace(/\s+/g, "-")}`, logoUrl, sheets: [{ name: spec.title.slice(0, 28), title: spec.title, columns: cols, rows } as unknown as ExcelSheet<Record<string, unknown>>] }, pick);
    } catch (e) { toastExportError(e); throw e; }
  };
  return (
    <DataTable
      columns={columns}
      data={rows}
      loading={spec.loading}
      error={spec.error}
      onRetry={spec.retry}
      getRowId={spec.rowId}
      toolbar={<div className="ms-auto"><ExportButton onExport={onExport} rowCount={rows.length} disabled={rows.length === 0} /></div>}
      emptyState={<EmptyState title={t("payables.empty.rows", "Nothing for this period.")} />}
    />
  );
}

export function PurchasingReportsPage() {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const { branchId } = useScope();
  const filters = useListFilters(purchasingReportsSearch);
  const logoUrl = useExportLogo();
  const f = filters.values;
  const from = f.from || `${businessDate().slice(0, 4)}-01-01`;
  const to = f.to || businessDate();
  const params = { from, to, ...(branchId ? { branch_id: branchId } : {}), ...(f.supplier ? { supplier_id: f.supplier } : {}) } as never;
  const on = (k: Tab) => ({ query: { enabled: !!orgId && f.tab === k } });

  const purchases = useReportPurchases(orgId, params, on("bySupplier"));
  const openPos = useReportOpenPos(orgId, params, on("openPos"));
  const perf = useReportSupplierPerformance(orgId, params, on("performance"));
  const ppv = useReportPpv(orgId, params, on("ppv"));
  const exceptions = useReportMatchExceptions(orgId, params, on("matchExceptions"));
  const vat = useReportInputVat(orgId, params, on("inputVat"));

  const L = (key: string, fb: string) => t(key, fb);
  const supplierCol = { key: "supplier", header: L("payables.col.supplier", "Supplier") };

  const bySupplier: Spec<NonNullable<typeof purchases.data>[number]> = {
    rows: purchases.data, loading: purchases.isLoading, error: purchases.error, retry: () => void purchases.refetch(), title: L("payables.reports.bySupplier", "Purchases"),
    // The server groups by month, supplier, branch and item: unique.
    rowId: (r) => `${r.month}-${r.supplier_id}-${r.org_ingredient_id}-${r.branch_id}`,
    columns: [
      { key: "month", header: L("payables.col.month", "Month"), cell: (r) => r.month, plain: (r) => r.month },
      { ...supplierCol, cell: (r) => r.supplier_name ?? "—", plain: (r) => r.supplier_name ?? "" },
      { key: "branch", header: L("payables.col.place", "Place"), cell: (r) => r.branch_name, plain: (r) => r.branch_name },
      { key: "item", header: L("payables.col.item", "Item"), cell: (r) => r.item_name, plain: (r) => r.item_name },
      { key: "received", header: L("payables.reports.received", "Received"), cell: (r) => fmtNumber(r.qty_received), plain: (r) => r.qty_received, type: "number", numeric: true },
      { key: "returned", header: L("payables.reports.returned", "Returned"), cell: (r) => fmtNumber(r.qty_returned), plain: (r) => r.qty_returned, type: "number", numeric: true },
      { key: "net", header: L("payables.reports.net", "Net"), cell: (r) => fmtMoney(r.value_net), plain: (r) => r.value_net, type: "money", numeric: true },
    ],
  };
  const openSpec: Spec<NonNullable<typeof openPos.data>[number]> = {
    rows: openPos.data, loading: openPos.isLoading, error: openPos.error, retry: () => void openPos.refetch(), title: L("payables.reports.openPos", "Open orders and backorders"),
    rowId: (r) => r.purchase_order_line_id,
    columns: [
      { key: "po", header: L("payables.col.ref", "Ref"), cell: (r) => <bdi>{r.reference ?? r.purchase_order_id.slice(0, 8)}</bdi>, plain: (r) => r.reference ?? "" },
      { ...supplierCol, cell: (r) => r.supplier_name ?? "—", plain: (r) => r.supplier_name ?? "" },
      { key: "branch", header: L("payables.col.place", "Place"), cell: (r) => r.branch_name, plain: (r) => r.branch_name },
      { key: "item", header: L("payables.col.item", "Item"), cell: (r) => r.item_name, plain: (r) => r.item_name },
      { key: "expected", header: L("payables.reports.expected", "Expected"), cell: (r) => (r.expected_at ? `${fmtDate(r.expected_at)}${r.late ? ` · ${L("payables.reports.late", "Late")}` : ""}` : "—"), plain: (r) => r.expected_at ?? "" },
      { key: "remaining", header: L("payables.reports.remaining", "Remaining"), cell: (r) => `${fmtNumber(r.remaining)} ${r.purchase_unit}`, plain: (r) => r.remaining, type: "number", numeric: true },
      { key: "value", header: L("payables.col.amount", "Amount"), cell: (r) => fmtMoney(r.remaining_value), plain: (r) => r.remaining_value, type: "money", numeric: true },
    ],
  };
  const perfSpec: Spec<NonNullable<typeof perf.data>[number]> = {
    rows: perf.data, loading: perf.isLoading, error: perf.error, retry: () => void perf.refetch(), title: L("payables.reports.performance", "Supplier performance"),
    rowId: (r) => r.supplier_id,
    columns: [
      { ...supplierCol, cell: (r) => r.supplier_name, plain: (r) => r.supplier_name },
      { key: "orders", header: L("payables.reports.orders", "Orders"), cell: (r) => fmtNumber(r.orders), plain: (r) => r.orders, type: "integer", numeric: true },
      { key: "ontime", header: L("payables.reports.onTimeRate", "On-time rate"), cell: (r) => (r.on_time_bp == null ? "—" : fmtBp(r.on_time_bp)), plain: (r) => (r.on_time_bp == null ? null : r.on_time_bp / 100), numeric: true },
      { key: "fill", header: L("payables.reports.fillRate", "Fill rate"), cell: (r) => (r.fill_bp == null ? "—" : fmtBp(r.fill_bp)), plain: (r) => (r.fill_bp == null ? null : r.fill_bp / 100), numeric: true },
      { key: "lead", header: L("payables.reports.avgLeadDays", "Average lead time (days)"), cell: (r) => (r.avg_lead_days == null ? "—" : fmtNumber(r.avg_lead_days, { maximumFractionDigits: 1 })), plain: (r) => r.avg_lead_days ?? null, type: "number", numeric: true },
    ],
  };
  const ppvSpec: Spec<NonNullable<typeof ppv.data>[number]> = {
    rows: ppv.data, loading: ppv.isLoading, error: ppv.error, retry: () => void ppv.refetch(), title: L("payables.reports.ppv", "Price differences"),
    rowId: (r) => `${r.doc_id}-${r.purchase_order_line_id}-${r.quantity}-${r.bill_unit_price}`,
    columns: [
      { key: "ref", header: L("payables.col.ref", "Ref"), cell: (r) => <bdi>{r.ref}</bdi>, plain: (r) => r.ref },
      { ...supplierCol, cell: (r) => r.supplier_name, plain: (r) => r.supplier_name },
      { key: "item", header: L("payables.col.item", "Item"), cell: (r) => r.item_name, plain: (r) => r.item_name },
      { key: "po", header: L("payables.match.ordered", "Ordered"), cell: (r) => fmtMoney(r.po_unit_price, { maxFractionDigits: 6 }), plain: (r) => r.po_unit_price, type: "money", numeric: true },
      { key: "bill", header: L("payables.match.billed", "Billed"), cell: (r) => fmtMoney(r.bill_unit_price, { maxFractionDigits: 6 }), plain: (r) => r.bill_unit_price, type: "money", numeric: true },
      { key: "var", header: L("payables.reports.variance", "Difference"), cell: (r) => fmtMoney(r.variance, { signed: true }), plain: (r) => r.variance, type: "money", numeric: true },
    ],
  };
  // Match exceptions are three lists; they read as one table of rows with a kind.
  type Ex = { id: string; kind: string; ref: string; who: string; detail: string };
  const exRows: Ex[] | undefined = exceptions.data && [
    ...exceptions.data.warned_bills.map((b) => ({ id: `w-${b.doc_id}`, kind: L("payables.reports.billsWithWarnings", "Bills with warnings"), ref: b.ref, who: b.supplier_name, detail: b.warnings.map((w: MatchWarning) => { const s = warningSentence(w, b.supplier_name); return t(s.key, s.fallback, s.params); }).join(" ") })),
    ...exceptions.data.received_not_billed.map((r) => ({ id: `r-${r.purchase_order_line_id}`, kind: L("payables.reports.receivedNotBilled", "Received, not billed"), ref: r.reference ?? "", who: r.supplier_name ?? "", detail: `${r.item_name}: ${fmtNumber(r.qty_to_bill)} · ${fmtMoney(r.value)}` })),
    ...exceptions.data.billed_not_received.map((r) => ({ id: `b-${r.doc_id}-${r.purchase_order_line_id}`, kind: L("payables.reports.billedNotReceived", "Billed, not received"), ref: r.ref, who: "", detail: `${r.item_name}: ${fmtNumber(r.billed_qty)} / ${fmtNumber(r.received_qty)}` })),
  ];
  const exSpec: Spec<Ex> = {
    rows: exRows, loading: exceptions.isLoading, error: exceptions.error, retry: () => void exceptions.refetch(), title: L("payables.reports.matchExceptions", "Match exceptions"),
    rowId: (r) => r.id,
    columns: [
      { key: "kind", header: L("payables.col.status", "Status"), cell: (r) => r.kind, plain: (r) => r.kind },
      { key: "ref", header: L("payables.col.ref", "Ref"), cell: (r) => <bdi>{r.ref}</bdi>, plain: (r) => r.ref },
      { ...supplierCol, cell: (r) => r.who, plain: (r) => r.who },
      { key: "detail", header: L("payables.col.document", "Document"), cell: (r) => r.detail, plain: (r) => r.detail },
    ],
  };
  const vatSpec: Spec<NonNullable<typeof vat.data>[number]> = {
    rows: vat.data, loading: vat.isLoading, error: vat.error, retry: () => void vat.refetch(), title: L("payables.reports.inputVat", "Input VAT"),
    // Grouped by month and branch: unique.
    rowId: (r) => `${r.month}-${r.branch_id}`,
    columns: [
      { key: "month", header: L("payables.col.month", "Month"), cell: (r) => r.month, plain: (r) => r.month },
      { key: "branch", header: L("payables.col.place", "Place"), cell: (r) => r.branch_name ?? L("payables.central", "Central"), plain: (r) => r.branch_name ?? "" },
      { key: "bills", header: L("payables.reports.bills", "Bills"), cell: (r) => fmtNumber(r.bills), plain: (r) => r.bills, type: "integer", numeric: true },
      { key: "subtotal", header: L("payables.field.subtotal", "Total before VAT"), cell: (r) => fmtMoney(r.subtotal), plain: (r) => r.subtotal, type: "money", numeric: true },
      { key: "vat", header: L("payables.field.vat", "VAT"), cell: (r) => fmtMoney(r.vat), plain: (r) => r.vat, type: "money", numeric: true },
      { key: "total", header: L("payables.col.total", "Total"), cell: (r) => fmtMoney(r.total), plain: (r) => r.total, type: "money", numeric: true },
    ],
  };

  const dates = (
    <div className="flex flex-wrap items-center gap-2">
      <DatePicker dateOnly value={from} onChange={(v) => filters.set({ from: v })} aria-label={t("payables.field.from", "From")} />
      <DatePicker dateOnly value={to} onChange={(v) => filters.set({ to: v })} aria-label={t("payables.field.to", "To")} />
    </div>
  );

  return (
    <Page>
      <Tabs value={f.tab} onValueChange={(v) => filters.set({ tab: v as Tab })} className="gap-6">
        <PageHeader
          title={t("payables.reports.title", "Purchasing reports")}
          actions={dates}
          below={
            <PageTabsList prefetch="tab">
              <PageTabsTrigger value="bySupplier" className="first:ps-0">{L("payables.reports.bySupplier", "Purchases")}</PageTabsTrigger>
              <PageTabsTrigger value="openPos">{L("payables.reports.openPos", "Open orders and backorders")}</PageTabsTrigger>
              <PageTabsTrigger value="performance">{L("payables.reports.performance", "Supplier performance")}</PageTabsTrigger>
              <PageTabsTrigger value="ppv">{L("payables.reports.ppv", "Price differences")}</PageTabsTrigger>
              <PageTabsTrigger value="matchExceptions">{L("payables.reports.matchExceptions", "Match exceptions")}</PageTabsTrigger>
              <PageTabsTrigger value="inputVat">{L("payables.reports.inputVat", "Input VAT")}</PageTabsTrigger>
            </PageTabsList>
          }
        />
        <TabsContent value="bySupplier"><p className="mb-2 text-xs text-muted-foreground">{L("payables.reports.netOfReturns", "Receipts net of returns.")}</p><ReportTable spec={bySupplier} logoUrl={logoUrl} /></TabsContent>
        <TabsContent value="openPos"><ReportTable spec={openSpec} logoUrl={logoUrl} /></TabsContent>
        <TabsContent value="performance"><ReportTable spec={perfSpec} logoUrl={logoUrl} /></TabsContent>
        <TabsContent value="ppv"><ReportTable spec={ppvSpec} logoUrl={logoUrl} /></TabsContent>
        <TabsContent value="matchExceptions"><ReportTable spec={exSpec} logoUrl={logoUrl} /></TabsContent>
        <TabsContent value="inputVat"><ReportTable spec={vatSpec} logoUrl={logoUrl} /></TabsContent>
      </Tabs>
    </Page>
  );
}
