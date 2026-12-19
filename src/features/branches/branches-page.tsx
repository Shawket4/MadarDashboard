import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { GitBranch, MapPin, Pencil, Plus, Printer, Trash2, Warehouse, Factory } from "lucide-react";
import { toast } from "@/components/ui/toast";

import { Page, PageHeader } from "@/components/app/page";
import { EmptyState } from "@/components/app/empty-state";
import { DataTable } from "@/components/app/data-table";
import { StatCard } from "@/components/app/stat-card";
import { ExportButton } from "@/components/app/export-button";
import { useConfirm } from "@/components/app/confirm-dialog";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/app/status-pill";
import { RowAction } from "@/features/users/row-action";
import { BranchDialog } from "./branch-dialog";
import { invalidateBranches } from "./util";
import { deleteBranch, useListBranches } from "@/data/api/generated/api";
import type { Branch } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { exportFile, type ExcelColumn, toastExportError } from "@/lib/excel";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { usePageSearch } from "@/data/scope/use-page-search";
import { OverflowText } from "@/components/ui/overflow-text";

export function BranchesPage() {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const confirm = useConfirm();

  // `/branches` is unpaginated — one request returns every branch in the org —
  // so the table already holds the whole set and the export has nothing to walk.
  const list = useListBranches({ org_id: orgId ?? "" }, { query: { enabled: !!orgId } });
  const branches = useMemo(() => list.data ?? [], [list.data]);

  const logoUrl = useExportLogo();
  const [exporting, setExporting] = useState(false);

  const [s, update] = usePageSearch<{ edit: string }>();
  const editId = s.edit ?? null;
  const isNew = editId === "new" || editId === "new-warehouse" || editId === "new-factory";
  const editing = editId && !isNew ? (branches.find((b) => b.id === editId) ?? null) : null;
  const dlgOpen = isNew || !!editing;

  // Grouped by kind: branches, then warehouses, then factories (each keeps the server's order).
  const grouped = useMemo(() => {
    const rank = (b: Branch) => (b.kind === "factory" ? 2 : b.kind === "warehouse" ? 1 : 0);
    return [...branches].sort((a, b) => rank(a) - rank(b));
  }, [branches]);

  const remove = async (b: Branch) => {
    if (await confirm({ title: t("branches.deleteTitle", { name: b.name, defaultValue: `Delete ${b.name}?` }), description: t("branches.deleteDescription", "Its tills, printer settings and stock levels go with it. Past orders stay in reports."), destructive: true, confirmLabel: t("common.delete", "Delete") })) {
      try { await deleteBranch(b.id); void invalidateBranches(); toast.success(t("branches.deletedToast", "Branch deleted")); } catch (e) { toast.error(getErrorMessage(e)); }
    }
  };

  const columns = useMemo<ColumnDef<Branch>[]>(
    () => [
      {
        accessorKey: "name", header: t("common.name", "Name"), meta: { label: t("common.name", "Name"), phone: "title" },
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">{row.original.kind === "factory" ? <Factory className="size-4" /> : row.original.kind === "warehouse" ? <Warehouse className="size-4" /> : <GitBranch className="size-4" />}</span>
            <div className="min-w-0">
              <p className="flex items-center gap-2 truncate text-sm font-semibold">
                {row.original.name}
                {row.original.kind === "factory" ? <StatusPill tone="info" size="sm">{t("branches.kindFactory", "Factory")}</StatusPill> : row.original.kind === "warehouse" ? <StatusPill tone="info" size="sm">{t("branches.kindWarehouse", "Warehouse")}</StatusPill> : null}
              </p>
              {row.original.address ? <OverflowText as="p" className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3 shrink-0" /> {row.original.address}</OverflowText> : null}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "phone", header: t("branches.phone", "Phone"), meta: { label: t("branches.phone", "Phone"), numeric: true, align: "start" },
        cell: ({ row }) => row.original.phone ? <span dir="ltr">{row.original.phone}</span> : <span className="text-muted-foreground">—</span>,
      },
      {
        accessorKey: "printer_brand", header: t("branches.printer", "Printer"), meta: { label: t("branches.printer", "Printer") },
        cell: ({ row }) => row.original.printer_brand ? (
          <div className="flex items-center gap-1.5">
            <Printer className="size-3 text-muted-foreground" />
            <div><p className="text-xs font-semibold capitalize">{row.original.printer_brand}</p><p dir="ltr" className="font-mono text-xs text-muted-foreground">{row.original.printer_ip}:{row.original.printer_port}</p></div>
          </div>
        ) : <span className="text-xs text-muted-foreground">{t("branches.noPrinter", "No printer")}</span>,
      },
      {
        accessorKey: "is_active", header: t("common.status", "Status"),
        meta: { label: t("common.status", "Status") },
        cell: ({ row }) => row.original.is_active
          ? <StatusPill tone="success">{t("common.active", "Active")}</StatusPill>
          : <StatusPill tone="neutral">{t("common.inactive", "Inactive")}</StatusPill>,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, update],
  );

  const handleExport = async () => {
    const cols: ExcelColumn<Branch>[] = [
      { header: t("common.name", "Name"), accessor: (b) => b.name, type: "text", width: 28 },
      { header: t("branches.address", "Address"), accessor: (b) => b.address ?? "—", type: "text", width: 32 },
      { header: t("branches.phone", "Phone"), accessor: (b) => b.phone ?? "—", type: "text", width: 18 },
      { header: t("branches.timezone", "Timezone"), accessor: (b) => b.timezone, type: "text", width: 18 },
      { header: t("branches.printer", "Printer"), accessor: (b) => (b.printer_brand ? `${b.printer_brand} @ ${b.printer_ip}:${b.printer_port}` : "—"), type: "text", width: 26 },
      { header: t("common.status", "Status"), accessor: (b) => (b.is_active ? t("common.active", "Active") : t("common.inactive", "Inactive")), type: "text", width: 12 },
    ];
    setExporting(true);
    try {
      await exportFile({ filename: "Madar-Branches", logoUrl, sheets: [{ name: t("branches.title", "Branches"), title: t("branches.title", "Branches"), rows: branches as unknown as Record<string, unknown>[], columns: cols as unknown as ExcelColumn<Record<string, unknown>>[] }] });
    } catch (e) {
      toastExportError(e);
      throw e;
    } finally {
      setExporting(false);
    }
  };

  if (!orgId) return <Page><PageHeader title={t("branches.title", "Branches")} /><EmptyState icon={GitBranch} title={t("branches.pickOrg", "Select an organization")} description={t("branches.pickOrgDescription", "Choose an organization from the sidebar to view and manage its branches.")} /></Page>;

  return (
    <Page>
      <PageHeader
        title={t("branches.title", "Branches")}
        description={t("branches.subtitle", "Manage your branch locations and printer config")}
        actions={<><ExportButton onExport={handleExport} rowCount={branches.length} loading={exporting} disabled={!branches.length} /><Button variant="outline" onClick={() => update({ edit: "new-warehouse" })}><Warehouse className="size-4" /> {t("branches.newWarehouse", "New warehouse")}</Button><Button onClick={() => update({ edit: "new" })}><Plus className="size-4" /> {t("common.new", "New")}</Button></>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("common.total", "Total")} value={branches.length} loading={list.isLoading} />
        <StatCard label={t("common.active", "Active")} value={branches.filter((b) => b.is_active).length} loading={list.isLoading} />
        <StatCard label={t("branches.warehouses", "Warehouses")} value={branches.filter((b) => b.kind === "warehouse").length} loading={list.isLoading} />
        <StatCard label={t("common.inactive", "Inactive")} value={branches.filter((b) => !b.is_active).length} loading={list.isLoading} />
      </div>
      <DataTable
          columns={columns}
          data={grouped}
          loading={list.isLoading}
          error={list.error}
          onRetry={() => void list.refetch()}
          rowActions={(r) => (
            <>
              <RowAction label={t("common.edit", "Edit")} onClick={() => update({ edit: r.id })}><Pencil className="size-4" /></RowAction>
              <RowAction destructive label={t("common.delete", "Delete")} onClick={() => void remove(r)}><Trash2 className="size-4" /></RowAction>
            </>
          )}
          getRowId={(b) => b.id}
          onRowClick={(b) => update({ edit: b.id })}
          searchPlaceholder={t("common.search", "Search…")}
          emptyState={<EmptyState icon={GitBranch} title={t("branches.empty", "Branches you add appear here")} />}
        />
      {dlgOpen ? <BranchDialog orgId={orgId} branch={editing} defaultKind={editId === "new-factory" ? "factory" : editId === "new-warehouse" ? "warehouse" : "branch"} open={dlgOpen} onOpenChange={(o) => { if (!o) update({ edit: undefined }); }} /> : null}
    </Page>
  );
}
