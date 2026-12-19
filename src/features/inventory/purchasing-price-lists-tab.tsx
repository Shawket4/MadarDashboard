import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { MinusCircle, MoreHorizontal, PlusCircle, Tag } from "lucide-react";
import { toast } from "@/components/ui/toast";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { StatusPill } from "@/components/app/status-pill";
import { useConfirm } from "@/components/app/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { SupplierPriceLine } from "@/data/api/generated/models";
import { deletePriceLine, useListCatalog, useListPriceLines, useListSuppliers } from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { useExportLogo } from "@/hooks/use-export-logo";
import { exportFile, type ExcelColumn, toastExportError } from "@/lib/excel";
import { fmtDate, fmtMoney, fmtNumber } from "@/lib/format";
import { invalidateInventory } from "./lib";
import { PriceLineDialog } from "./price-line-dialog";

const ALL = "all";

/** Price lists (inventory › purchasing). Shown only with the org's payables module on. */
export function PurchasingPriceListsTab({ orgId }: { orgId: string }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const authz = useAuthz();
  const canRead = authz.can(Cap.purchasingPricesRead);
  const canEdit = authz.can(Cap.purchasingPricesEdit);
  const logoUrl = useExportLogo();

  const [supplierFilter, setSupplierFilter] = useState(ALL);
  const [itemFilter, setItemFilter] = useState(ALL);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editLine, setEditLine] = useState<SupplierPriceLine | null>(null);
  const [exporting, setExporting] = useState(false);

  const suppliers = useListSuppliers(orgId, { query: { enabled: !!orgId } });
  const catalog = useListCatalog(orgId, undefined, { query: { enabled: !!orgId } });
  const lines = useListPriceLines(
    orgId,
    {
      include_inactive: true,
      ...(supplierFilter !== ALL ? { supplier_id: supplierFilter } : {}),
      ...(itemFilter !== ALL ? { org_ingredient_id: itemFilter } : {}),
    },
    { query: { enabled: !!orgId && canRead } },
  );

  const supplierName = useMemo(() => new Map((suppliers.data ?? []).map((s) => [s.id, s.name])), [suppliers.data]);
  const itemById = useMemo(() => new Map((catalog.data ?? []).map((c) => [c.id, c])), [catalog.data]);
  const rows = lines.data ?? [];

  const nameOfSupplier = (l: SupplierPriceLine) => l.supplier_name ?? supplierName.get(l.supplier_id) ?? "—";
  const nameOfItem = (l: SupplierPriceLine) => l.ingredient_name ?? itemById.get(l.org_ingredient_id)?.name ?? "—";
  const unitText = (u: string) => t(`units.${u}`, u);
  const fromText = (l: SupplierPriceLine) =>
    t("inventory.purchasing.fromQtyValue", "{{qty}} or more", { qty: `${fmtNumber(l.min_qty)} ${unitText(l.purchase_unit)}` });
  const priceText = (l: SupplierPriceLine) => fmtMoney(l.price_exact, { maxFractionDigits: 6 });
  const leadText = (l: SupplierPriceLine) =>
    l.lead_days == null ? "—" : t("inventory.purchasing.days", { count: l.lead_days, defaultValue: l.lead_days === 1 ? "1 day" : `${l.lead_days} days` });
  const validText = (l: SupplierPriceLine) =>
    !l.valid_from && !l.valid_to ? "—" : `${l.valid_from ? fmtDate(l.valid_from) : "…"} – ${l.valid_to ? fmtDate(l.valid_to) : "…"}`;

  const onDelete = async (l: SupplierPriceLine) => {
    if (await confirm({
      title: t("inventory.purchasing.deletePriceLine", "Delete this price?"),
      description: `${nameOfSupplier(l)} · ${nameOfItem(l)} · ${priceText(l)}`,
      destructive: true,
      confirmLabel: t("common.delete", "Delete"),
    })) {
      try {
        await deletePriceLine(l.id);
        await invalidateInventory();
        toast.success(t("common.done", "Done"));
      } catch (e) {
        toast.error(getErrorMessage(e));
      }
    }
  };

  const columns = useMemo<ColumnDef<SupplierPriceLine>[]>(() => [
    {
      id: "supplier",
      header: t("inventory.purchasing.supplier", "Supplier"),
      meta: { label: t("inventory.purchasing.supplier", "Supplier"), phone: "title" },
      cell: ({ row }) => <span className="font-medium">{nameOfSupplier(row.original)}</span>,
    },
    {
      id: "item",
      header: t("inventory.purchasing.item", "Item"),
      meta: { label: t("inventory.purchasing.item", "Item") },
      cell: ({ row: { original: l } }) => (
        <div>
          <span>{nameOfItem(l)}</span>
          {l.supplier_code ? <div className="text-xs text-muted-foreground">{l.supplier_code}</div> : null}
        </div>
      ),
    },
    {
      id: "unit",
      header: t("inventory.catalog.unit", "Unit"),
      meta: { label: t("inventory.catalog.unit", "Unit") },
      cell: ({ row }) => unitText(row.original.purchase_unit),
    },
    {
      id: "from",
      header: t("inventory.purchasing.fromQty", "From"),
      meta: { label: t("inventory.purchasing.fromQty", "From"), numeric: true },
      cell: ({ row }) => fromText(row.original),
    },
    {
      id: "price",
      header: t("inventory.purchasing.price", "Price"),
      meta: { label: t("inventory.purchasing.price", "Price"), numeric: true },
      cell: ({ row }) => (
        <span className="font-semibold tabular">
          {priceText(row.original)} <span className="text-xs font-normal text-muted-foreground">/ {unitText(row.original.purchase_unit)}</span>
        </span>
      ),
    },
    {
      id: "lead",
      header: t("inventory.purchasing.lead", "Lead"),
      meta: { label: t("inventory.purchasing.lead", "Lead") },
      cell: ({ row }) => leadText(row.original),
    },
    {
      accessorKey: "priority",
      header: t("inventory.purchasing.priority", "Priority"),
      meta: { label: t("inventory.purchasing.priority", "Priority"), numeric: true },
    },
    {
      id: "valid",
      header: t("inventory.purchasing.validPeriod", "Valid"),
      meta: { label: t("inventory.purchasing.validPeriod", "Valid") },
      cell: ({ row }) => validText(row.original),
    },
    {
      id: "state",
      header: t("common.status", "Status"),
      meta: { label: t("common.status", "Status") },
      cell: ({ row }) =>
        row.original.is_active
          ? null
          : <StatusPill tone="neutral" icon={MinusCircle}>{t("inventory.purchasing.inactive", "Inactive")}</StatusPill>,
    },
    {
      id: "actions",
      // The empty label the shared table expects: the phone card names no "actions".
      header: "",
      enableHiding: false,
      cell: ({ row }) =>
        canEdit ? (
          <div className="text-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t("common.moreActions", "More actions")} onClick={(e) => e.stopPropagation()}>
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuItem onClick={() => { setEditLine(row.original); setDialogOpen(true); }}>{t("common.edit", "Edit")}</DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={() => void onDelete(row.original)}>{t("common.delete", "Delete")}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : null,
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t, canEdit, supplierName, itemById]);

  const handleExport = async () => {
    const cols: ExcelColumn<SupplierPriceLine>[] = [
      { header: t("inventory.purchasing.supplier", "Supplier"), accessor: (l) => nameOfSupplier(l), type: "text", width: 24 },
      { header: t("inventory.purchasing.item", "Item"), accessor: (l) => nameOfItem(l), type: "text", width: 26 },
      { header: t("inventory.purchasing.supplierItemCode", "Supplier's item code"), accessor: (l) => l.supplier_code ?? "", type: "text", width: 18 },
      { header: t("inventory.catalog.unit", "Unit"), accessor: (l) => unitText(l.purchase_unit), type: "text", width: 12 },
      { header: t("inventory.purchasing.fromQty", "From"), accessor: (l) => l.min_qty, type: "number", width: 12 },
      { header: t("inventory.purchasing.price", "Price"), accessor: (l) => l.price_exact, type: "money", width: 14 },
      { header: t("inventory.purchasing.leadDays", "Lead time (days)"), accessor: (l) => l.lead_days ?? "", type: "number", width: 12 },
      { header: t("inventory.purchasing.priority", "Priority"), accessor: (l) => l.priority, type: "number", width: 10 },
      { header: t("inventory.purchasing.validFrom", "Valid from"), accessor: (l) => l.valid_from ?? "", type: "text", width: 14 },
      { header: t("inventory.purchasing.validTo", "Valid to"), accessor: (l) => l.valid_to ?? "", type: "text", width: 14 },
      { header: t("common.status", "Status"), accessor: (l) => (l.is_active ? t("common.active", "Active") : t("inventory.purchasing.inactive", "Inactive")), type: "text", width: 12 },
    ];
    setExporting(true);
    try {
      await exportFile({
        filename: "Madar-PriceLists",
        logoUrl,
        sheets: [{
          name: t("inventory.purchasing.priceLists", "Price lists"),
          title: t("inventory.purchasing.priceLists", "Price lists"),
          rows: rows as unknown as Record<string, unknown>[],
          columns: cols as unknown as ExcelColumn<Record<string, unknown>>[],
        }],
      });
    } catch (e) {
      toastExportError(e);
      throw e;
    } finally {
      setExporting(false);
    }
  };

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={supplierFilter} onValueChange={setSupplierFilter}>
        <SelectTrigger className="h-9 w-48" aria-label={t("inventory.purchasing.supplier", "Supplier")}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("inventory.purchasing.allSuppliers", "All suppliers")}</SelectItem>
          {(suppliers.data ?? []).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={itemFilter} onValueChange={setItemFilter}>
        <SelectTrigger className="h-9 w-48" aria-label={t("inventory.purchasing.item", "Item")}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("inventory.purchasing.allItems", "All items")}</SelectItem>
          {(catalog.data ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
        </SelectContent>
      </Select>
      <div className="ms-auto flex items-center gap-2">
        <ExportButton onExport={handleExport} rowCount={rows.length} loading={exporting} disabled={!rows.length} />
        {canEdit ? (
          <Button onClick={() => { setEditLine(null); setDialogOpen(true); }}>
            <PlusCircle className="size-4" />
            {t("inventory.purchasing.newPriceLine", "New price")}
          </Button>
        ) : null}
      </div>
    </div>
  );

  if (!canRead) return <EmptyState icon={Tag} title={t("inventory.purchasing.noPriceLines", "No price lists yet")} />;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {t("inventory.purchasing.priorityHint", "1 comes first. Priority picks the supplier; price decides only within one supplier.")}
      </p>
      <DataTable
        columns={columns}
        data={rows}
        loading={lines.isLoading}
        error={lines.error}
        onRetry={() => void lines.refetch()}
        getRowId={(l) => l.id}
        toolbar={toolbar}
        emptyState={<EmptyState icon={Tag} title={t("inventory.purchasing.noPriceLines", "No price lists yet")} />}
      />
      <PriceLineDialog
        orgId={orgId}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        suppliers={suppliers.data ?? []}
        catalog={catalog.data ?? []}
        line={editLine}
      />
    </div>
  );
}
