import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { Boxes, Check, Factory, MoreHorizontal, MinusCircle, PackageCheck, PlusCircle, SendHorizonal, Tags, Truck, TrendingDown, Undo2, Users, Warehouse, XCircle } from "lucide-react";
import { toast } from "@/components/ui/toast";

import { Page, PageHeader } from "@/components/app/page";
import { SectionHeader } from "@/components/app/section-header";
import { StatusPill } from "@/components/app/status-pill";
import { PageTabsList, PageTabsTrigger } from "@/components/app/page-tabs";
import { DataTable } from "@/components/app/data-table";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { useConfirm } from "@/components/app/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PurchaseOrder, PurchaseOrderFull, ReorderSuggestion, Supplier } from "@/data/api/generated/models";
import {
  approvePurchaseOrder, cancelPurchaseOrder, closePurchaseOrderShort, deleteSupplier, getGetPurchaseOrderQueryOptions,
  getPurchaseOrder, rejectPurchaseOrder, sendPurchaseOrder, submitPurchaseOrder,
  useListBranches, useListCatalog, useListPurchaseOrders, useListSuppliers, useReorderSuggestions,
} from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { queryClient } from "@/data/api/query";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { useCurrentOrg, useOrgModules } from "@/hooks/use-org-modules";
import { useScope } from "@/data/scope/use-scope";
import { useListFilters, tableStateFrom } from "@/data/scope/use-list-filters";
import { purchasingSearch } from "./search";
import { purchaseOrdersParams, purchasingTab, reorderParams } from "./queries";
import { fmtDate, fmtDateTime, fmtMoney, fmtNumber, fmtUnit } from "@/lib/format";
import { exportFile, type ExcelColumn, toastExportError } from "@/lib/excel";
import { PO_STATUS_TONES, PO_STATUSES, invalidateInventory, poActions, reorderPrefillLines, type PoAction } from "./lib";
import { PurchaseOrderDialog, type POPrefillLine } from "./purchase-order-dialog";
import { ReceiveDialog } from "./receive-dialog";
import { SupplierDialog } from "./supplier-dialog";
import { PoDetailSheet, type PoSheetAction } from "./po-detail-sheet";
import { PoRejectDialog } from "./po-reject-dialog";
import { PoCloseShortDialog } from "./po-close-short-dialog";
import { PoNoteDialog } from "./po-note-dialog";
import { downloadPoPdf, poMessage, poRef, whatsappUrl } from "./po-send";
import { PurchasingPriceListsTab } from "./purchasing-price-lists-tab";
import { PurchasingReturnsTab } from "./purchasing-returns-tab";

type ReorderLine = ReorderSuggestion["lines"][number];

/** "Nothing to order" when covered; else "500 kg · 10 sacks" for a packed item, or the plain quantity. */
function suggestedText(l: ReorderLine, t: TFunction): ReactNode {
  if (l.covered) return <span className="text-muted-foreground">{t("inventory.purchasing.nothingToOrder", "Nothing to order")}</span>;
  const qty = `${fmtNumber(l.suggested_qty)} ${fmtUnit(l.unit)}`;
  return (
    <span className="font-semibold">
      {l.suggested_packs != null && l.pack_unit
        ? t("inventory.purchasing.qtyInPacks", "{{qty}} · {{packs}} {{packUnit}}", { qty, packs: fmtNumber(l.suggested_packs), packUnit: l.pack_unit })
        : qty}
    </span>
  );
}

export function PurchasingPage() {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const orgId = useOrgId();
  const { branchId, scopeBranchId, isAllBranches } = useScope();
  // Only what the server would take (purchase_orders:create/update,
  // suppliers:create/update/delete): a read-only role sees no write.
  const authz = useAuthz();
  const canCreatePo = authz.can(Cap.purchasingOrdersCreate);
  const canEditPo = authz.can(Cap.purchasingOrdersEdit);
  const canCreateSupplier = authz.can(Cap.purchasingSuppliersCreate);
  const canEditSupplier = authz.can(Cap.purchasingSuppliersEdit);
  const canDeleteSupplier = authz.can(Cap.purchasingSuppliersDelete);
  // Every D2 screen belongs to the payables module; with it off this page is today's.
  const payables = useOrgModules().includes("payables");
  const canApprove = authz.can(Cap.purchasingOrdersApprove);
  const canReadPrices = authz.can(Cap.purchasingPricesRead);
  const orgName = useCurrentOrg()?.name ?? "";
  // Tab, status filter, sort/page and supplier search live in the URL (./search.ts).
  const filters = useListFilters(purchasingSearch);
  // Reorder works under "All branches" too (one group per place and supplier).
  const rawTab = purchasingTab(filters.values, branchId);
  // Price lists and Returns exist only with payables on (and the price caps for the lists).
  const tab = (rawTab === "prices" && !(payables && canReadPrices)) || (rawTab === "returns" && !payables) ? "orders" : rawTab;
  const setTab = (v: string) => filters.set({ tab: v as typeof filters.values.tab });

  // Orders state
  const statusFilter: string = filters.values.status;
  const setStatusFilter = (v: string) => filters.set({ status: v as typeof filters.values.status });
  const [poDialogOpen, setPoDialogOpen] = useState(false);
  const [receivePoId, setReceivePoId] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [reorderPrefill, setReorderPrefill] = useState<{ supplierId: string | null; branchId: string; lines: POPrefillLine[] } | null>(null);
  // D2: the order sheet, the steps that ask for a note, edit and alternative quotes.
  const [detailId, setDetailId] = useState<string | null>(null);
  const [rejectPo, setRejectPo] = useState<PurchaseOrder | null>(null);
  const [closeShortPo, setCloseShortPo] = useState<PurchaseOrder | null>(null);
  const [cancelPo, setCancelPo] = useState<PurchaseOrder | null>(null);
  const [editPo, setEditPo] = useState<PurchaseOrderFull | null>(null);
  const [alternativeOf, setAlternativeOf] = useState<{ id: string; ref: string } | null>(null);

  // Suppliers state
  const [supplierDialogOpen, setSupplierDialogOpen] = useState(false);
  const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);

  const suppliers = useListSuppliers(orgId ?? "", { query: { enabled: !!orgId } });
  const catalog = useListCatalog(orgId ?? "", undefined, { query: { enabled: !!orgId } });
  // Same params as the sidebar prefetch (./queries.ts).
  const orders = useListPurchaseOrders(scopeBranchId, purchaseOrdersParams(filters.values), { query: { enabled: !!scopeBranchId } });
  // Orders over the approval line that wait for this person (an approver); the same rows sit in the table too.
  const waiting = useMemo(
    () => (payables && canApprove ? (orders.data ?? []).filter((po) => po.status === "to_approve") : []),
    [payables, canApprove, orders.data],
  );
  const reorder = useReorderSuggestions(scopeBranchId, reorderParams, { query: { enabled: tab === "reorder" && !!scopeBranchId } });
  // Each location's kind (branch, warehouse, factory), for the "Delivers to" icon.
  const branchList = useListBranches({ org_id: orgId ?? "" }, { query: { enabled: !!orgId && isAllBranches } });
  const kindById = useMemo(
    () => new Map((Array.isArray(branchList.data) ? branchList.data : []).map((b) => [b.id, b.kind as string])),
    [branchList.data],
  );
  const anyCovered = (reorder.data ?? []).some((g) => g.lines.some((l) => l.covered));

  const logoUrl = useExportLogo();
  const [exporting, setExporting] = useState(false);

  const onSubmitPo = async (po: PurchaseOrder) => {
    setSubmittingId(po.id);
    try {
      // An empty body is today's bare POST: no note for other quotes.
      const answer = await submitPurchaseOrder(po.id, {});
      await invalidateInventory();
      toast.success(
        answer?.status === "to_approve"
          ? t("inventory.purchasing.sentForApproval", "Sent for approval")
          : t("inventory.purchasing.orderPlaced", "Order placed"),
      );
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSubmittingId(null);
    }
  };

  const openReorderPo = (suggestion: ReorderSuggestion) => {
    setReorderPrefill({
      supplierId: suggestion.supplier_id ?? null,
      branchId: suggestion.branch_id,
      lines: reorderPrefillLines(suggestion.lines),
    });
    setPoDialogOpen(true);
  };

  const onCancelPo = async (po: PurchaseOrder) => {
    if (await confirm({
      title: t("inventory.purchasing.cancelTitle", { ref: po.reference || `#${po.id.slice(0, 8)}`, defaultValue: `Cancel purchase order ${po.reference || `#${po.id.slice(0, 8)}`}?` }),
      description: t("inventory.purchasing.cancelConsequence", "The supplier order is voided and nothing more can be received against it."),
      destructive: true,
      confirmLabel: t("inventory.purchasing.cancel", "Cancel order"),
    })) {
      try {
        await cancelPurchaseOrder(po.id, {});
        await invalidateInventory();
        toast.success(t("common.done", "Done"));
      } catch (e) { toast.error(getErrorMessage(e)); }
    }
  };

  /** The step each action runs; the sheet and the row ask the same way. */
  const runAction = async (a: PoSheetAction | PoAction, po: PurchaseOrder | PurchaseOrderFull) => {
    try {
      switch (a) {
        case "submit": return await onSubmitPo(po);
        case "approve":
          await approvePurchaseOrder(po.id, {});
          await invalidateInventory();
          toast.success(t("inventory.purchasing.approvedOrdered", "Approved and ordered"));
          return;
        case "reject": return setRejectPo(po);
        case "close_short": return setCloseShortPo(po);
        case "cancel": return payables ? setCancelPo(po) : await onCancelPo(po);
        case "receive": return setReceivePoId(po.id);
        case "edit":
        case "alternative": {
          const full = "lines" in po ? po : await getPurchaseOrder(po.id);
          if (a === "edit") setEditPo(full);
          else setAlternativeOf({ id: full.id, ref: poRef(full) });
          setReorderPrefill(a === "alternative"
            ? { supplierId: null, branchId: full.branch_id, lines: full.lines.map((l) => ({ org_ingredient_id: l.org_ingredient_id, quantity_ordered: l.quantity_ordered, purchase_unit: l.purchase_unit })) }
            : null);
          setPoDialogOpen(true);
          return;
        }
        case "send_pdf":
        case "send_whatsapp": {
          const full = "lines" in po ? po : await getPurchaseOrder(po.id);
          if (a === "send_pdf") {
            await downloadPoPdf(t, full, orgName, logoUrl);
          } else {
            const supplier = (suppliers.data ?? []).find((s) => s.id === full.supplier_id);
            window.open(whatsappUrl(supplier, poMessage(t, full, orgName)), "_blank", "noopener");
          }
          await sendPurchaseOrder(po.id, { channel: a === "send_pdf" ? "pdf" : "whatsapp" });
          await invalidateInventory();
          return;
        }
        default: return;
      }
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const onDeleteSupplier = async (s: Supplier) => {
    if (await confirm({
      title: t("inventory.purchasing.deleteSupplierConfirm", { name: s.name, defaultValue: `Delete supplier "${s.name}"?` }),
      description: t("inventory.purchasing.deleteSupplierConsequence", "The supplier is removed from your list. Past purchase orders keep their records."),
      destructive: true,
      confirmLabel: t("common.delete", "Delete"),
    })) {
      try {
        await deleteSupplier(s.id);
        await invalidateInventory();
        toast.success(t("common.done", "Done"));
      } catch (e) { toast.error(getErrorMessage(e)); }
    }
  };

  const orderColumns = useMemo<ColumnDef<PurchaseOrder>[]>(() => [
    {
      accessorKey: "reference",
      header: t("inventory.purchasing.reference", "Reference"),
      meta: { label: t("inventory.purchasing.reference", "Reference"), phone: "title" },
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-2">
          <bdi className="font-medium">{row.original.reference || `#${row.original.id.slice(0, 8)}`}</bdi>
          {payables && row.original.is_late ? <StatusPill tone="danger" size="sm">{t("inventory.purchasing.late", "Late")}</StatusPill> : null}
        </span>
      ),
    },
    ...(isAllBranches
      ? ([{
          accessorKey: "branch_name",
          header: t("inventory.purchasing.deliversTo", "Delivers to"),
          meta: { label: t("inventory.purchasing.deliversTo", "Delivers to") },
          cell: ({ row }) => (
            <span className="inline-flex items-center gap-1.5">
              {kindById.get(row.original.branch_id) === "factory" ? <Factory className="size-3.5 text-muted-foreground" aria-hidden /> : null}
              {kindById.get(row.original.branch_id) === "warehouse" ? <Warehouse className="size-3.5 text-muted-foreground" aria-hidden /> : null}
              {row.original.branch_name ?? "—"}
            </span>
          ),
        }] as ColumnDef<PurchaseOrder>[])
      : []),
    {
      accessorKey: "supplier_name",
      header: t("inventory.purchasing.supplier", "Supplier"),
      meta: { label: t("inventory.purchasing.supplier", "Supplier") },
      cell: ({ row }) => row.original.supplier_name ?? <span className="text-muted-foreground">—</span>,
    },
    {
      accessorKey: "status",
      header: t("inventory.purchasing.status", "Status"),
      meta: { label: t("inventory.purchasing.status", "Status") },
      cell: ({ row }) => (
        <StatusPill popOn={row.original.status} tone={PO_STATUS_TONES[row.original.status] ?? "neutral"}>
          {t(`inventory.purchasing.statuses.${row.original.status}`, row.original.status)}
        </StatusPill>
      ),
    },
    ...(payables
      ? ([{
          accessorKey: "total",
          header: t("inventory.purchasing.grandTotal", "Total"),
          meta: { label: t("inventory.purchasing.grandTotal", "Total"), numeric: true },
          cell: ({ row }) => <bdi className="font-mono">{fmtMoney(row.original.total ?? 0)}</bdi>,
        }] as ColumnDef<PurchaseOrder>[])
      : []),
    {
      accessorKey: "expected_at",
      header: t("inventory.purchasing.expectedAt", "Expected"),
      meta: { label: t("inventory.purchasing.expectedAt", "Expected"), numeric: true },
      cell: ({ row }) => fmtDate(row.original.expected_at),
    },
    {
      accessorKey: "created_at",
      header: t("inventory.purchasing.createdAt", "Created"),
      meta: { label: t("inventory.purchasing.createdAt", "Created"), numeric: true },
      cell: ({ row }) => fmtDate(row.original.created_at),
    },
    {
      id: "actions",
      // The empty label the shared table expects: the phone card names no "actions".
      header: "",
      enableHiding: false,
      cell: ({ row }) => {
        const po = row.original;
        const acts = poActions(po, { payables, canEdit: canEditPo, canApprove });
        const canSubmit = acts.includes("submit");
        const canReceive = acts.includes("receive");
        const canCancel = acts.includes("cancel");
        return (
          <div className="flex items-center justify-end gap-1">
            {acts.includes("approve") ? (
              <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); void runAction("approve", po); }}>
                <Check className="size-4" />
                {t("inventory.purchasing.approve", "Approve")}
              </Button>
            ) : null}
            {canSubmit ? (
              <Button
                variant="outline" size="sm"
                loading={submittingId === po.id}
                onClick={(e) => { e.stopPropagation(); void onSubmitPo(po); }}
              >
                <SendHorizonal className="size-4" />
                {t("inventory.purchasing.placeOrder", "Place order")}
              </Button>
            ) : null}
            {canReceive ? (
              <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); setReceivePoId(po.id); }}>
                <PackageCheck className="size-4" />
                {po.status === "partially_received" ? t("inventory.purchasing.receiveRemaining", "Receive remaining") : t("inventory.purchasing.receive", "Receive")}
              </Button>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t("common.moreActions", "More actions")} onClick={(e) => e.stopPropagation()}>
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuItem onClick={() => (payables ? setDetailId(po.id) : setReceivePoId(po.id))}>{t("inventory.purchasing.viewOrder", "View order")}</DropdownMenuItem>
                {acts.includes("edit") ? (
                  <DropdownMenuItem onClick={() => void runAction("edit", po)}>{t("inventory.purchasing.editOrder", "Edit order")}</DropdownMenuItem>
                ) : null}
                {acts.includes("send") ? (
                  <>
                    <DropdownMenuItem onClick={() => void runAction("send_pdf", po)}>{t("inventory.purchasing.sendPdf", "Download PDF")}</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => void runAction("send_whatsapp", po)}>{t("inventory.purchasing.sendWhatsapp", "Share on WhatsApp")}</DropdownMenuItem>
                  </>
                ) : null}
                {acts.includes("reject") ? (
                  <DropdownMenuItem onClick={() => void runAction("reject", po)}>{t("inventory.purchasing.reject", "Send back with a note")}</DropdownMenuItem>
                ) : null}
                {acts.includes("close_short") ? (
                  <DropdownMenuItem onClick={() => void runAction("close_short", po)}>{t("inventory.purchasing.closeShort", "Close short")}</DropdownMenuItem>
                ) : null}
                {canCancel ? (
                  <DropdownMenuItem variant="destructive" onClick={() => void runAction("cancel", po)}>
                    <XCircle className="size-4" />
                    {t("inventory.purchasing.cancel", "Cancel order")}
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t, isAllBranches, canEditPo, canApprove, payables, kindById, submittingId]);

  const supplierColumns = useMemo<ColumnDef<Supplier>[]>(() => [
    { accessorKey: "name", header: t("inventory.purchasing.supplier", "Supplier"), meta: { label: t("inventory.purchasing.supplier", "Supplier"), phone: "title" }, cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    {
      accessorKey: "contact_name",
      header: t("inventory.purchasing.contactName", "Contact name"),
      meta: { label: t("inventory.purchasing.contactName", "Contact name") },
      cell: ({ row }) => row.original.contact_name ?? "—",
    },
    {
      accessorKey: "email",
      header: t("inventory.purchasing.email", "Email"),
      meta: { label: t("inventory.purchasing.email", "Email") },
      cell: ({ row }) => row.original.email ?? "—",
    },
    {
      accessorKey: "phone",
      header: t("inventory.purchasing.phone", "Phone"),
      meta: { label: t("inventory.purchasing.phone", "Phone"), numeric: true, align: "start" },
      cell: ({ row }) => row.original.phone ?? "—",
    },
    {
      accessorKey: "is_active",
      header: t("common.status", "Status"),
      meta: { label: t("common.status", "Status") },
      cell: ({ row }) =>
        row.original.is_active
          ? <StatusPill tone="success">{t("common.active", "Active")}</StatusPill>
          : <StatusPill tone="neutral" icon={MinusCircle}>{t("common.inactive", "Inactive")}</StatusPill>,
    },
    {
      id: "actions",
      // The empty label the shared table expects: the phone card names no "actions".
      header: "",
      enableHiding: false,
      cell: ({ row }) =>
        canEditSupplier || canDeleteSupplier ? (
          <div className="text-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t("common.moreActions", "More actions")} onClick={(e) => e.stopPropagation()}><MoreHorizontal className="size-4" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                {canEditSupplier ? (
                  <DropdownMenuItem onClick={() => { setEditSupplier(row.original); setSupplierDialogOpen(true); }}>{t("common.edit", "Edit")}</DropdownMenuItem>
                ) : null}
                {canDeleteSupplier ? (
                  <DropdownMenuItem variant="destructive" onClick={() => void onDeleteSupplier(row.original)}>{t("common.delete", "Delete")}</DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : null,
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t, canEditSupplier, canDeleteSupplier]);

  const reorderColumns = useMemo<ColumnDef<ReorderLine>[]>(() => [
    {
      accessorKey: "ingredient_name",
      header: t("inventory.catalog.name", "Ingredient"),
      meta: { label: t("inventory.catalog.name", "Ingredient"), phone: "title" },
      cell: ({ row: { original: l } }) => (
        <div>
          <span className="font-medium">{l.ingredient_name}</span>
          {(l.open_orders ?? []).map((o) => (
            <div key={o.id} className="text-xs text-muted-foreground">
              {t("inventory.purchasing.openOrderRef", "{{ref}} · {{supplier}}", {
                ref: o.reference || `#${o.id.slice(0, 8)}`,
                supplier: o.supplier_name ?? "—",
              })}
            </div>
          ))}
        </div>
      ),
    },
    ...(isAllBranches
      ? ([{
          id: "place",
          header: t("inventory.purchasing.place", "Place"),
          meta: { label: t("inventory.purchasing.place", "Place") },
          cell: ({ row }) => row.original.branch_name,
        }] as ColumnDef<ReorderLine>[])
      : []),
    {
      id: "on_hand",
      header: t("inventory.catalog.onHand", "On hand"),
      meta: { label: t("inventory.catalog.onHand", "On hand"), numeric: true },
      cell: ({ row }) => <span className="text-[color-mix(in_oklch,var(--color-destructive)_60%,var(--color-foreground))]">{fmtNumber(row.original.on_hand)} {fmtUnit(row.original.unit)}</span>,
    },
    {
      id: "par_min",
      header: t("inventory.purchasing.minimum", "Minimum"),
      meta: { label: t("inventory.purchasing.minimum", "Minimum"), numeric: true },
      cell: ({ row }) => `${fmtNumber(row.original.par_min)} ${fmtUnit(row.original.unit)}`,
    },
    {
      id: "on_order",
      header: t("inventory.purchasing.onOrder", "On order"),
      meta: { label: t("inventory.purchasing.onOrder", "On order"), numeric: true },
      cell: ({ row: { original: l } }) => (
        <div>
          <div>{fmtNumber(l.on_order)} {fmtUnit(l.unit)}</div>
          {l.on_order_draft > 0 ? (
            <div className="text-xs text-muted-foreground">
              {t("inventory.purchasing.onOrderDrafts", "{{qty}} in drafts", { qty: `${fmtNumber(l.on_order_draft)} ${fmtUnit(l.unit)}` })}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      id: "in_transit",
      header: t("inventory.purchasing.inTransit", "On the way"),
      meta: { label: t("inventory.purchasing.inTransit", "On the way"), numeric: true },
      cell: ({ row }) => `${fmtNumber(row.original.in_transit)} ${fmtUnit(row.original.unit)}`,
    },
    {
      id: "suggested",
      header: t("inventory.purchasing.suggested", "Suggested qty"),
      meta: { label: t("inventory.purchasing.suggested", "Suggested qty"), numeric: true },
      cell: ({ row: { original: l } }) => suggestedText(l, t),
    },
  ], [t, isAllBranches]);

  // Both endpoints are unpaginated: the purchase-order list already carries the
  // active status filter server-side, and suppliers are an org-wide list. So the
  // visible tab's data IS the file's data.
  const handleExport = async () => {
    if (tab === "orders") {
      const cols: ExcelColumn<PurchaseOrder>[] = [
        { header: t("inventory.purchasing.reference", "Reference"), accessor: (po) => po.reference || `#${po.id.slice(0, 8)}`, type: "text", width: 20 },
        { header: t("inventory.purchasing.supplier", "Supplier"), accessor: (po) => po.supplier_name ?? "—", type: "text", width: 22 },
        { header: t("inventory.purchasing.status", "Status"), accessor: (po) => t(`inventory.purchasing.statuses.${po.status}`, po.status), type: "text", width: 16 },
        { header: t("inventory.purchasing.expectedAt", "Expected"), accessor: (po) => po.expected_at ?? "", type: "date", width: 16 },
        { header: t("inventory.purchasing.createdAt", "Created"), accessor: (po) => po.created_at, type: "date", width: 16 },
      ];
      setExporting(true);
      try {
        await exportFile({ filename: "Madar-PurchaseOrders", logoUrl, sheets: [{ name: t("inventory.purchasing.orders", "Purchase orders"), title: t("inventory.purchasing.orders", "Purchase orders"), rows: (orders.data ?? []) as unknown as Record<string, unknown>[], columns: cols as unknown as ExcelColumn<Record<string, unknown>>[] }] });
      } catch (e) {
        toastExportError(e);
        throw e;
      } finally {
        setExporting(false);
      }
    } else if (tab === "reorder") {
      const rows = (reorder.data ?? []).flatMap((g) => g.lines);
      const cols: ExcelColumn<ReorderLine>[] = [
        { header: t("inventory.catalog.name", "Ingredient"), accessor: (l) => l.ingredient_name, type: "text", width: 26 },
        { header: t("inventory.purchasing.place", "Place"), accessor: (l) => l.branch_name, type: "text", width: 20 },
        { header: t("inventory.catalog.onHand", "On hand"), accessor: (l) => l.on_hand, type: "number", width: 12 },
        { header: t("inventory.purchasing.minimum", "Minimum"), accessor: (l) => l.par_min, type: "number", width: 12 },
        { header: t("inventory.purchasing.onOrder", "On order"), accessor: (l) => l.on_order, type: "number", width: 12 },
        { header: t("inventory.purchasing.inTransit", "On the way"), accessor: (l) => l.in_transit, type: "number", width: 12 },
        { header: t("inventory.purchasing.suggested", "Suggested qty"), accessor: (l) => (l.covered ? 0 : l.suggested_qty), type: "number", width: 14 },
        { header: t("inventory.catalog.unit", "Unit"), accessor: (l) => fmtUnit(l.unit), type: "text", width: 10 },
      ];
      setExporting(true);
      try {
        await exportFile({ filename: "Madar-Reorder", logoUrl, sheets: [{ name: t("inventory.purchasing.reorder", "Reorder"), title: t("inventory.purchasing.reorder", "Reorder"), rows: rows as unknown as Record<string, unknown>[], columns: cols as unknown as ExcelColumn<Record<string, unknown>>[] }] });
      } catch (e) {
        toastExportError(e);
        throw e;
      } finally {
        setExporting(false);
      }
    } else {
      const cols: ExcelColumn<Supplier>[] = [
        { header: t("inventory.purchasing.supplier", "Supplier"), accessor: (s) => s.name, type: "text", width: 26 },
        { header: t("inventory.purchasing.contactName", "Contact name"), accessor: (s) => s.contact_name ?? "—", type: "text", width: 22 },
        { header: t("inventory.purchasing.email", "Email"), accessor: (s) => s.email ?? "—", type: "text", width: 26 },
        { header: t("inventory.purchasing.phone", "Phone"), accessor: (s) => s.phone ?? "—", type: "text", width: 18 },
        { header: t("common.status", "Status"), accessor: (s) => (s.is_active ? t("common.active", "Active") : t("common.inactive", "Inactive")), type: "text", width: 12 },
      ];
      setExporting(true);
      try {
        await exportFile({ filename: "Madar-Suppliers", logoUrl, sheets: [{ name: t("inventory.purchasing.suppliers", "Suppliers"), title: t("inventory.purchasing.suppliers", "Suppliers"), rows: (suppliers.data ?? []) as unknown as Record<string, unknown>[], columns: cols as unknown as ExcelColumn<Record<string, unknown>>[] }] });
      } catch (e) {
        toastExportError(e);
        throw e;
      } finally {
        setExporting(false);
      }
    }
  };

  const exportCount = tab === "orders"
    ? orders.data?.length
    : tab === "reorder"
      ? (reorder.data ?? []).reduce((n, g) => n + g.lines.length, 0)
      : suppliers.data?.length;

  if (!orgId) {
    return (
      <Page>
        <PageHeader title={t("inventory.purchasing.title", "Purchasing")} />
        <EmptyState icon={Boxes} title={t("inventory.pickOrg", "Select an organization to manage inventory")} />
      </Page>
    );
  }

  return (
    <Page>
      <Tabs value={tab} onValueChange={setTab} className="gap-6">
      <PageHeader
        title={t("inventory.purchasing.title", "Purchasing")}
        actions={
          <>
            {tab === "prices" || tab === "returns" ? null : (
              <ExportButton onExport={handleExport} rowCount={exportCount} loading={exporting} disabled={!exportCount} />
            )}
            {tab === "orders" && canCreatePo ? (
              <Button onClick={() => setPoDialogOpen(true)}>
                <PlusCircle className="size-4" />
                {t("inventory.purchasing.newOrder", "New purchase order")}
              </Button>
            ) : tab === "suppliers" && canCreateSupplier ? (
              <Button onClick={() => { setEditSupplier(null); setSupplierDialogOpen(true); }}>
                <PlusCircle className="size-4" />
                {t("inventory.purchasing.newSupplier", "New supplier")}
              </Button>
            ) : null}
          </>
        }
        below={
          <PageTabsList prefetch="tab">
            <PageTabsTrigger value="orders" className="first:ps-0"><Truck className="size-4" /> {t("inventory.purchasing.orders", "Purchase orders")}</PageTabsTrigger>
            <PageTabsTrigger value="suppliers"><Users className="size-4" /> {t("inventory.purchasing.suppliers", "Suppliers")}</PageTabsTrigger>
            {payables && canReadPrices ? (
              <PageTabsTrigger value="prices"><Tags className="size-4" /> {t("inventory.purchasing.priceLists", "Price lists")}</PageTabsTrigger>
            ) : null}
            {payables ? (
              <PageTabsTrigger value="returns"><Undo2 className="size-4" /> {t("inventory.purchasing.returns", "Returns")}</PageTabsTrigger>
            ) : null}
            <PageTabsTrigger value="reorder"><TrendingDown className="size-4" /> {t("inventory.purchasing.reorder", "Reorder")}</PageTabsTrigger>
          </PageTabsList>
        }
      />

        <TabsContent value="orders">
          {waiting.length > 0 ? (
            <section className="mb-6 space-y-2" data-testid="po-waiting">
              <SectionHeader title={t("inventory.purchasing.waitingForYou", "Waiting for you")} count={waiting.length} />
              <ul className="divide-y rounded-lg border">
                {waiting.map((po) => (
                  <li key={po.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                    <button type="button" className="min-w-0 text-start" onClick={() => setDetailId(po.id)}>
                      <bdi className="font-medium">{poRef(po)}</bdi>
                      <span className="text-muted-foreground"> · {po.supplier_name ?? "—"} · <bdi>{fmtMoney(po.total ?? 0)}</bdi></span>
                      {po.submitted_by_name ? (
                        <span className="block text-xs text-muted-foreground">
                          {t("inventory.purchasing.submittedBy", "Submitted by {{name}} · {{when}}", { name: po.submitted_by_name, when: fmtDateTime(po.submitted_at) })}
                        </span>
                      ) : null}
                    </button>
                    <span className="flex items-center gap-1">
                      <Button size="sm" variant="outline" onClick={() => void runAction("reject", po)}>{t("inventory.purchasing.reject", "Send back with a note")}</Button>
                      <Button size="sm" onClick={() => void runAction("approve", po)}><Check className="size-4" />{t("inventory.purchasing.approve", "Approve")}</Button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <DataTable
            columns={orderColumns}
            data={orders.data ?? []}
            loading={orders.isLoading}
            error={orders.error}
            onRetry={() => void orders.refetch()}
            getRowId={(po) => po.id}
            onRowClick={(po) => (payables ? setDetailId(po.id) : setReceivePoId(po.id))}
            onRowPrefetch={(po) => void queryClient.prefetchQuery(getGetPurchaseOrderQueryOptions(po.id))}
            urlState={tableStateFrom(filters)}
            toolbar={
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("inventory.purchasing.allStatuses", "All statuses")}</SelectItem>
                  {PO_STATUSES.map((s) => <SelectItem key={s} value={s}>{t(`inventory.purchasing.statuses.${s}`, s)}</SelectItem>)}
                </SelectContent>
              </Select>
            }
            emptyState={<EmptyState icon={Truck} title={t("inventory.purchasing.noOrders", "No purchase orders yet")} />}
          />
        </TabsContent>

        <TabsContent value="suppliers">
          <DataTable
            columns={supplierColumns}
            data={suppliers.data ?? []}
            loading={suppliers.isLoading}
            error={suppliers.error}
            onRetry={() => void suppliers.refetch()}
            getRowId={(s) => s.id}
            searchPlaceholder={t("common.search", "Search")}
            urlState={tableStateFrom(filters, { q: "sq", sort: "ssort", page: "spage" })}
            emptyState={<EmptyState icon={Users} title={t("inventory.purchasing.noSuppliers", "No suppliers yet")} />}
          />
        </TabsContent>

        {payables && canReadPrices ? (
          <TabsContent value="prices">
            <PurchasingPriceListsTab orgId={orgId} />
          </TabsContent>
        ) : null}

        {payables ? (
          <TabsContent value="returns">
            <PurchasingReturnsTab orgId={orgId} branchId={branchId} scopeBranchId={scopeBranchId} isAllBranches={isAllBranches} />
          </TabsContent>
        ) : null}

        <TabsContent value="reorder">
          {reorder.isError ? (
            <ErrorState
              title={t("inventory.purchasing.reorderFailed", "Couldn't load reorder suggestions")}
              onRetry={() => void reorder.refetch()}
            />
          ) : reorder.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-8 w-48" />
              <DataTable columns={reorderColumns} data={[]} loading hideViewOptions />
            </div>
          ) : (reorder.data ?? []).length === 0 ? (
            <EmptyState icon={TrendingDown} title={t("inventory.purchasing.noReorder", "No items to reorder")} description={t("inventory.purchasing.noReorderHint", "All stocked items are above their reorder point.")} />
          ) : (
            <div className="space-y-8">
              {anyCovered ? (
                <p className="text-sm text-muted-foreground">{t("inventory.purchasing.coveredHint", "Already on order or on the way, so it is not suggested twice.")}</p>
              ) : null}
              {(reorder.data ?? []).map((suggestion) => (
                <section key={`${suggestion.branch_id}:${suggestion.supplier_id ?? "none"}`} className="space-y-3">
                  <SectionHeader
                    title={`${isAllBranches ? `${suggestion.branch_name} · ` : ""}${suggestion.supplier_name ?? t("inventory.purchasing.noSupplier", "No supplier")}`}
                    count={suggestion.lines.length}
                    trailing={
                      canCreatePo && reorderPrefillLines(suggestion.lines).length > 0 ? (
                        <Button size="sm" onClick={() => openReorderPo(suggestion)}>
                          <PlusCircle className="size-4" />
                          {t("inventory.purchasing.createDraftPo", "Create draft PO")}
                        </Button>
                      ) : undefined
                    }
                  />
                  <DataTable
                    columns={reorderColumns}
                    data={suggestion.lines}
                    getRowId={(l) => l.org_ingredient_id}
                    hideViewOptions
                  />
                </section>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <PurchaseOrderDialog
        branchId={branchId}
        prefillBranchId={reorderPrefill?.branchId}
        open={poDialogOpen}
        onOpenChange={(o) => { setPoDialogOpen(o); if (!o) { setReorderPrefill(null); setEditPo(null); setAlternativeOf(null); } }}
        editPo={editPo}
        alternativeOf={alternativeOf}
        suppliers={suppliers.data ?? []}
        catalog={catalog.data ?? []}
        prefillSupplierId={reorderPrefill?.supplierId}
        prefillLines={reorderPrefill?.lines}
        />
      {payables ? (
        <>
          <PoDetailSheet
            poId={detailId}
            onOpenChange={(o) => !o && setDetailId(null)}
            onAction={(a, po) => void runAction(a, po)}
          />
          <PoRejectDialog
            open={!!rejectPo}
            onOpenChange={(o) => !o && setRejectPo(null)}
            reference={rejectPo ? poRef(rejectPo) : ""}
            onConfirm={async (note) => {
              try {
                await rejectPurchaseOrder(rejectPo!.id, { note });
                await invalidateInventory();
                toast.success(t("inventory.purchasing.sentBack", "Sent back"));
              } catch (e) { toast.error(getErrorMessage(e)); throw e; }
            }}
          />
          <PoCloseShortDialog
            open={!!closeShortPo}
            onOpenChange={(o) => !o && setCloseShortPo(null)}
            reference={closeShortPo ? poRef(closeShortPo) : ""}
            onConfirm={async (reason) => {
              try {
                await closePurchaseOrderShort(closeShortPo!.id, { reason });
                await invalidateInventory();
                toast.success(t("common.done", "Done"));
              } catch (e) { toast.error(getErrorMessage(e)); throw e; }
            }}
          />
          <PoNoteDialog
            open={!!cancelPo}
            onOpenChange={(o) => !o && setCancelPo(null)}
            title={t("inventory.purchasing.cancelTitle", { ref: cancelPo ? poRef(cancelPo) : "", defaultValue: `Cancel purchase order ${cancelPo ? poRef(cancelPo) : ""}?` })}
            description={t("inventory.purchasing.cancelConsequence", "The supplier order is voided and nothing more can be received against it.")}
            label={t("inventory.purchasing.cancelNote", "Note (optional)")}
            confirmLabel={t("inventory.purchasing.cancel", "Cancel order")}
            destructive
            onConfirm={async (note) => {
              try {
                await cancelPurchaseOrder(cancelPo!.id, note ? { note } : {});
                await invalidateInventory();
                toast.success(t("common.done", "Done"));
              } catch (e) { toast.error(getErrorMessage(e)); throw e; }
            }}
          />
        </>
      ) : null}
      <ReceiveDialog poId={receivePoId} open={!!receivePoId} onOpenChange={(o) => !o && setReceivePoId(null)} />
      <SupplierDialog orgId={orgId} open={supplierDialogOpen} onOpenChange={setSupplierDialogOpen} supplier={editSupplier} />
    </Page>
  );
}
