import { useIsFree } from "@/hooks/use-plan";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { CreditCard, EyeOff, Pencil, Plus } from "lucide-react";
import { toast } from "@/components/ui/toast";

import { Page, PageHeader } from "@/components/app/page";
import { EmptyState } from "@/components/app/empty-state";
import { DataTable } from "@/components/app/data-table";
import { StatCard } from "@/components/app/stat-card";
import { chartColor } from "@/components/app/chart-card";
import { ExportButton } from "@/components/app/export-button";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { PaymentMethodDialog } from "./payment-method-dialog";
import { AvailabilityTab } from "./availability-tab";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { PageTabsList, PageTabsTrigger } from "@/components/app/page-tabs";
import { iconFor, invalidatePaymentMethods, isSystemMethod, labelOf } from "./util";
import { activatePaymentMethod, deactivatePaymentMethod, useListPaymentMethods } from "@/data/api/generated/api";
import type { OrgPaymentMethod } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { exportFile, type ExcelColumn, toastExportError } from "@/lib/excel";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { usePageSearch } from "@/data/scope/use-page-search";
import { tableStateFrom, useListFilters } from "@/data/scope/use-list-filters";
import { paymentMethodsSearch } from "./search";
import { OverflowText } from "@/components/ui/overflow-text";

export function PaymentMethodsPage() {
  const { t, i18n } = useTranslation();
  const orgId = useOrgId();

  // A short configuration list on an unpaginated endpoint: what the table shows
  // IS the whole set, so the export reads it straight from memory.
  const list = useListPaymentMethods({ query: { enabled: !!orgId } });
  // Talabat's tenders are a delivery channel, a paid-plan feature: Free does not see them (the server refuses turning them on).
  const free = useIsFree();
  const methods = useMemo(() => (list.data ?? []).filter((m) => !(free && m.name.startsWith("talabat_"))), [list.data, free]);

  const logoUrl = useExportLogo();
  const [exporting, setExporting] = useState(false);
  const label = (m: OrgPaymentMethod) => labelOf(m, i18n.language);

  const [s, update] = usePageSearch<{ edit: string }>();
  // The table's search and page live in the URL (./search.ts), restored on return.
  const filters = useListFilters(paymentMethodsSearch);
  const editId = s.edit ?? null;
  const editing = editId && editId !== "new" ? (methods.find((m) => m.id === editId) ?? null) : null;
  const dlgOpen = editId === "new" || !!editing;

  const toggle = async (m: OrgPaymentMethod) => {
    try { await (m.is_active ? deactivatePaymentMethod(m.id) : activatePaymentMethod(m.id)); void invalidatePaymentMethods(); } catch (e) { toast.error(getErrorMessage(e)); }
  };

  // Partner sharing is a paid-plan setting: Free has no such column.
  const columns = useMemo<ColumnDef<OrgPaymentMethod>[]>(
    () => ([
      {
        accessorKey: "name", header: t("common.name", "Name"),
        cell: ({ row }) => {
          const Icon = iconFor(row.original.icon);
          const color = row.original.color?.startsWith("#") ? row.original.color : chartColor(2);
          return (
            <div className="flex items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full text-white" style={{ backgroundColor: color }}><Icon className="size-3.5" /></span>
              <div className="min-w-0">
                <OverflowText as="p" className="text-sm font-semibold">{label(row.original)}</OverflowText>
                {isSystemMethod(row.original) ? <p className="text-xs text-muted-foreground">{t("settings.pm.system", "System")}</p> : null}
              </div>
            </div>
          );
        },
      },
      { accessorKey: "is_cash", header: t("common.type", "Type"), cell: ({ row }) => <Badge variant={row.original.is_cash ? "outline" : "secondary"} className={row.original.is_cash ? "border-transparent bg-success/15 text-success" : ""}>{row.original.is_cash ? t("settings.pm.cashBase", "Cash") : t("settings.pm.nonCash", "Non-cash")}</Badge> },
      {
        id: "visible_in_integrations",
        header: t("settings.pm.partners", "Partners"),
        // Only ever flagged when hidden: the default is visible, so a badge on
        // every row would be noise rather than information.
        cell: ({ row }) =>
          row.original.visible_in_integrations === false ? (
            <Badge variant="outline" className="border-transparent bg-muted text-muted-foreground">
              <EyeOff className="size-3" /> {t("settings.pm.hiddenFromPartners", "Hidden")}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        accessorKey: "is_active", header: t("common.status", "Status"),
        cell: ({ row }) => (
          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <Switch checked={row.original.is_active} onCheckedChange={() => void toggle(row.original)} />
            <Badge
              variant="outline"
              className={row.original.is_active
                ? "border-transparent bg-success/15 text-success"
                : "border-transparent bg-muted text-muted-foreground"}
            >
              {row.original.is_active
                ? t("common.active", "Active")
                : t("common.inactive", "Inactive")}
            </Badge>
          </div>
        ),
      },
      {
        id: "actions", header: "",
        cell: ({ row }) => (
          <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon-sm" onClick={() => update({ edit: row.original.id })}><Pencil className="size-4" /></Button>
          </div>
        ),
      },
    ] as ColumnDef<OrgPaymentMethod>[]).filter((c) => !(free && c.id === "visible_in_integrations")),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language, update, free],
  );

  const handleExport = async () => {
    const cols: ExcelColumn<OrgPaymentMethod>[] = [
      { header: t("settings.pm.id", "Identifier"), accessor: (m) => m.name, type: "text", width: 22 },
      { header: t("common.name", "Name"), accessor: (m) => label(m), type: "text", width: 28 },
      { header: t("common.type", "Type"), accessor: (m) => (m.is_cash ? t("settings.pm.cashBase", "Cash") : t("settings.pm.nonCash", "Non-cash")), type: "text", width: 14 },
      { header: t("common.status", "Status"), accessor: (m) => (m.is_active ? t("common.active", "Active") : t("common.inactive", "Inactive")), type: "text", width: 12 },
    ];
    setExporting(true);
    try {
      await exportFile({ filename: "Madar-PaymentMethods", logoUrl, sheets: [{ name: t("settings.paymentMethods", "Payment Methods"), title: t("settings.paymentMethods", "Payment Methods"), rows: methods as unknown as Record<string, unknown>[], columns: cols as unknown as ExcelColumn<Record<string, unknown>>[] }] });
    } catch (e) {
      toastExportError(e);
      throw e;
    } finally {
      setExporting(false);
    }
  };

  if (!orgId) return <Page><PageHeader title={t("settings.paymentMethods", "Payment Methods")} /><EmptyState icon={CreditCard} title={t("users.pickOrg", "Select an organization")} /></Page>;

  const active = methods.filter((m) => m.is_active).length;

  return (
    <Page>
      <PageHeader
        title={t("settings.paymentMethods", "Payment Methods")}
        description={t("settings.paymentMethodsHint", "Manage payment methods available for checkout.")}
        actions={<><ExportButton onExport={handleExport} rowCount={methods.length} loading={exporting} disabled={!methods.length} /><Button onClick={() => update({ edit: "new" })}><Plus className="size-4" /> {t("common.add", "Add")}</Button></>}
      />
      <Tabs value={filters.values.tab} onValueChange={(v) => filters.set({ tab: v as typeof filters.values.tab })} className="gap-6">
        <PageTabsList prefetch="tab">
          <PageTabsTrigger value="methods">{t("settings.paymentMethods", "Payment Methods")}</PageTabsTrigger>
          <PageTabsTrigger value="availability">{t("paymentMethods.availability.title", "Availability")}</PageTabsTrigger>
        </PageTabsList>
        <TabsContent value="availability"><AvailabilityTab /></TabsContent>
        <TabsContent value="methods" className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("common.total", "Total")} value={methods.length} loading={list.isLoading} />
        <StatCard label={t("common.active", "Active")} value={active} accent="success" loading={list.isLoading} />
        <StatCard label={t("common.inactive", "Inactive")} value={methods.length - active} accent="warning" loading={list.isLoading} />
        <StatCard label={t("settings.pm.systemMethods", "System methods")} value={methods.filter(isSystemMethod).length} accent="info" loading={list.isLoading} />
      </div>
      <DataTable
        columns={columns}
        data={methods}
        loading={list.isLoading}
        getRowId={(m) => m.id}
        onRowClick={(m) => update({ edit: m.id })}
        searchPlaceholder={t("common.search", "Search…")}
        urlState={tableStateFrom(filters)}
        emptyState={<EmptyState icon={CreditCard} title={t("common.noResults", "No results")} />}
      />
        </TabsContent>
      </Tabs>
      {dlgOpen ? <PaymentMethodDialog method={editing} open={dlgOpen} onOpenChange={(o) => { if (!o) update({ edit: undefined }); }} /> : null}
    </Page>
  );
}
