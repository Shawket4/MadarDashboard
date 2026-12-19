import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { PlusCircle, Undo2 } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { GoodsReceipt } from "@/data/api/generated/models";
import { useListBranches, useListCatalog, useListPurchaseReturns, useListSuppliers } from "@/data/api/generated/api";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { fmtDate, fmtMoney, fmtNumber, fmtUnit } from "@/lib/format";
import { returnTotal } from "./price-lines";
import { ReturnDialog } from "./return-dialog";

const ALL = "all";

interface Props {
  orgId: string;
  branchId: string | null;
  scopeBranchId: string;
  isAllBranches: boolean;
}

/** Returns to suppliers (inventory › purchasing). Shown only with the org's payables module on. */
export function PurchasingReturnsTab({ orgId, branchId, scopeBranchId, isAllBranches }: Props) {
  const { t } = useTranslation();
  const authz = useAuthz();
  const canReturn = authz.can(Cap.purchasingOrdersEdit);
  const [supplierFilter, setSupplierFilter] = useState(ALL);
  const [dialogOpen, setDialogOpen] = useState(false);

  const suppliers = useListSuppliers(orgId, { query: { enabled: !!orgId } });
  const catalog = useListCatalog(orgId, undefined, { query: { enabled: !!orgId } });
  const branches = useListBranches({ org_id: orgId }, { query: { enabled: !!orgId } });
  const returns = useListPurchaseReturns(
    scopeBranchId,
    supplierFilter !== ALL ? { supplier_id: supplierFilter } : undefined,
    { query: { enabled: !!scopeBranchId } },
  );

  const unitOf = useMemo(() => new Map((catalog.data ?? []).map((c) => [c.id, c.unit])), [catalog.data]);
  const placeOf = useMemo(
    () => new Map((Array.isArray(branches.data) ? branches.data : []).map((b) => [b.id, b.name])),
    [branches.data],
  );

  const itemsText = (r: GoodsReceipt) =>
    r.lines
      .map((l) => `${l.ingredient_name}, ${fmtNumber(Math.abs(l.quantity))} ${fmtUnit(unitOf.get(l.org_ingredient_id))}`.trim())
      .join(" · ");

  const outcomeText = (r: GoodsReceipt) =>
    r.for_credit == null
      ? "—"
      : r.for_credit
        ? t("inventory.purchasing.outcomeCredit", "Credit")
        : t("inventory.purchasing.outcomeReplacement", "Replacement");

  const columns = useMemo<ColumnDef<GoodsReceipt>[]>(() => [
    {
      id: "reference",
      header: t("inventory.purchasing.reference", "Reference"),
      meta: { label: t("inventory.purchasing.reference", "Reference"), phone: "title" },
      cell: ({ row }) => <span className="font-medium">{row.original.reference || `#${row.original.id.slice(0, 8)}`}</span>,
    },
    {
      id: "supplier",
      header: t("inventory.purchasing.supplier", "Supplier"),
      meta: { label: t("inventory.purchasing.supplier", "Supplier") },
      cell: ({ row: { original: r } }) => {
        // "From the delivery of {when} · place · reason"; an old return without the date shows its own.
        const from = r.returned_from_received_at
          ? t("inventory.purchasing.fromDelivery", "From the delivery of {{when}}", { when: fmtDate(r.returned_from_received_at) })
          : fmtDate(r.received_at);
        const sub = [
          from,
          isAllBranches ? placeOf.get(r.branch_id) : undefined,
          r.reason ?? undefined,
        ].filter(Boolean).join(" · ");
        return (
          <div>
            <span>{r.supplier_name ?? "—"}{r.po_reference ? <span className="text-muted-foreground"> · {r.po_reference}</span> : null}</span>
            {sub ? <div className="text-xs text-muted-foreground">{sub}</div> : null}
          </div>
        );
      },
    },
    {
      id: "items",
      header: t("inventory.purchasing.item", "Item"),
      meta: { label: t("inventory.purchasing.item", "Item") },
      cell: ({ row }) => itemsText(row.original),
    },
    {
      id: "value",
      header: t("inventory.purchasing.value", "Value"),
      meta: { label: t("inventory.purchasing.value", "Value"), numeric: true },
      cell: ({ row }) => <span className="font-semibold tabular">{fmtMoney(returnTotal(row.original))}</span>,
    },
    {
      id: "outcome",
      header: t("inventory.purchasing.outcome", "Outcome"),
      meta: { label: t("inventory.purchasing.outcome", "Outcome") },
      cell: ({ row }) => outcomeText(row.original),
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t, unitOf, placeOf, isAllBranches]);

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={supplierFilter} onValueChange={setSupplierFilter}>
        <SelectTrigger className="h-9 w-48" aria-label={t("inventory.purchasing.supplier", "Supplier")}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("inventory.purchasing.allSuppliers", "All suppliers")}</SelectItem>
          {(suppliers.data ?? []).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
        </SelectContent>
      </Select>
      {canReturn ? (
        <Button className="ms-auto" onClick={() => setDialogOpen(true)}>
          <PlusCircle className="size-4" />
          {t("inventory.purchasing.newReturn", "New return")}
        </Button>
      ) : null}
    </div>
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={returns.data ?? []}
        loading={returns.isLoading}
        error={returns.error}
        onRetry={() => void returns.refetch()}
        getRowId={(r) => r.id}
        toolbar={toolbar}
        emptyState={<EmptyState icon={Undo2} title={t("inventory.purchasing.noReturns", "No returns yet")} />}
      />
      <ReturnDialog open={dialogOpen} onOpenChange={setDialogOpen} branchId={branchId} />
    </>
  );
}
