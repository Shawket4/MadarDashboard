/**
 * Bills and Debit notes: one list, told apart by `kind`. Columns as the locked
 * visual: Ref / Supplier / Invoice / Due / Total / Open / Status.
 */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { FileText } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useListSupplierDocs } from "@/data/api/generated/api";
import type { DocKind, SupplierDoc } from "@/data/api/generated/models";
import { useListFilters, tableStateFrom } from "@/data/scope/use-list-filters";
import { useScope } from "@/data/scope/use-scope";
import { useOrgId } from "@/hooks/use-org-id";
import { fmtDate, fmtMoney } from "@/lib/format";
import { DocStatusPill, docSource, useSupplierOptions } from "./parts";
import { payablesSearch } from "./search";

export function docsParams(kind: DocKind, f: { status: string; pay: string; supplier: string; q: string }, branchId: string | null) {
  return {
    kind,
    ...(f.status !== "all" ? { status: f.status } : {}),
    ...(f.pay !== "all" ? { pay_state: f.pay } : {}),
    ...(f.supplier ? { supplier_id: f.supplier } : {}),
    ...(f.q ? { q: f.q } : {}),
    ...(branchId ? { branch_id: branchId } : {}),
    limit: 500,
  };
}

export function DocsTab({ kind, onOpen }: { kind: "bill" | "debit_note"; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const { branchId } = useScope();
  const filters = useListFilters(payablesSearch);
  const f = filters.values;
  const suppliers = useSupplierOptions();
  const q = useListSupplierDocs(orgId, docsParams(kind, f, branchId) as never, { query: { enabled: !!orgId } });

  const columns = useMemo<ColumnDef<SupplierDoc>[]>(() => [
    {
      accessorKey: "ref",
      header: t("payables.col.ref", "Ref"),
      meta: { label: t("payables.col.ref", "Ref"), phone: "title" },
      cell: ({ row }) => (
        <div>
          <bdi className="font-medium">{row.original.ref}</bdi>
          <div className="text-xs text-muted-foreground">{docSource(row.original, t as never)}</div>
        </div>
      ),
    },
    { accessorKey: "supplier_name", header: t("payables.col.supplier", "Supplier"), meta: { label: t("payables.col.supplier", "Supplier") } },
    {
      accessorKey: "supplier_number",
      header: t("payables.col.invoice", "Invoice"),
      meta: { label: t("payables.col.invoice", "Invoice") },
      cell: ({ row }) => <bdi>{row.original.supplier_number ?? "—"}</bdi>,
    },
    {
      accessorKey: "due_date",
      header: t("payables.col.due", "Due"),
      meta: { label: t("payables.col.due", "Due"), numeric: true },
      cell: ({ row }) => (row.original.due_date ? fmtDate(row.original.due_date) : "—"),
    },
    {
      accessorKey: "total",
      header: t("payables.col.total", "Total"),
      meta: { label: t("payables.col.total", "Total"), numeric: true },
      cell: ({ row }) => fmtMoney(row.original.total),
    },
    {
      accessorKey: "residual",
      header: kind === "bill" ? t("payables.col.open", "Open") : t("payables.col.onAccount", "On account"),
      meta: { label: t("payables.col.open", "Open"), numeric: true },
      cell: ({ row }) => (row.original.status === "posted" ? fmtMoney(row.original.residual) : "—"),
    },
    {
      accessorKey: "status",
      header: t("payables.col.status", "Status"),
      meta: { label: t("payables.col.status", "Status") },
      cell: ({ row }) => <DocStatusPill doc={row.original} />,
    },
  ], [t, kind]);

  const empty = kind === "bill" ? t("payables.empty.bills", "No bills yet.") : t("payables.empty.debitNotes", "No debit notes yet.");
  return (
    <DataTable
      columns={columns}
      data={q.data?.items ?? []}
      loading={q.isLoading}
      error={q.error}
      onRetry={() => void q.refetch()}
      getRowId={(d) => d.id}
      onRowClick={(d) => onOpen(d.id)}
      searchPlaceholder={t("common.search", "Search")}
      urlState={tableStateFrom(filters)}
      toolbar={
        <>
          <Select value={f.status} onValueChange={(v) => filters.set({ status: v as typeof f.status })}>
            <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("inventory.purchasing.allStatuses", "All statuses")}</SelectItem>
              {(["draft", "posted", "reversed", "cancelled"] as const).map((s) => <SelectItem key={s} value={s}>{t(`payables.status.${s}`, s)}</SelectItem>)}
            </SelectContent>
          </Select>
          {kind === "bill" ? (
            <Select value={f.pay} onValueChange={(v) => filters.set({ pay: v as typeof f.pay })}>
              <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("payables.col.status", "Status")}</SelectItem>
                {(["not_paid", "partial", "paid"] as const).map((s) => <SelectItem key={s} value={s}>{t(`payables.payState.${s}`, s)}</SelectItem>)}
              </SelectContent>
            </Select>
          ) : null}
          <Select value={f.supplier || "all"} onValueChange={(v) => filters.set({ supplier: v === "all" ? "" : v })}>
            <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("payables.col.supplier", "Supplier")}</SelectItem>
              {suppliers.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </>
      }
      emptyState={<EmptyState icon={FileText} title={empty} />}
    />
  );
}
