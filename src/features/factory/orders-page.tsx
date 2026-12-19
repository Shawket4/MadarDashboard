import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { ClipboardList, PlusCircle } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Page, PageHeader } from "@/components/app/page";
import { SegmentedControl } from "@/components/app/segmented-control";
import { StatusPill } from "@/components/app/status-pill";
import { Button } from "@/components/ui/button";
import { useListProductionOrders } from "@/data/api/generated/api";
import type { ProductionOrder } from "@/data/api/generated/models";
import { Cap } from "@/generated/capabilities";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useExportLogo } from "@/hooks/use-export-logo";
import { exportFile, toastExportError, type ExcelColumn } from "@/lib/excel";
import { businessDate, fmtDate, fmtNumber, fmtDateTime } from "@/lib/format";
import { NoFactory } from "./no-factory";
import { OrderDialog } from "./order-dialog";
import { OrderDrawer } from "./order-drawer";
import { ORDER_TONES, groupOrders, orderStatusLabel, unitLabel, type OrderGroupKey } from "./lib";
import { ordersListParams } from "./queries";
import { ordersSearch } from "./search";
import { useFactory } from "./use-factory";

type Tab = "draft" | "in_progress" | "done" | "all";

export function OrdersPage() {
  const { t } = useTranslation();
  const f = useFactory();
  const filters = useListFilters(ordersSearch);
  const tab: Tab = filters.values.tab;
  const [newOpen, setNewOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const logoUrl = useExportLogo();
  const today = businessDate();

  const factoryId = f.factory?.branch_id ?? "";
  const orders = useListProductionOrders(factoryId, ordersListParams(filters.values), { query: { enabled: !!factoryId } });
  const rows = useMemo(() => orders.data ?? [], [orders.data]);
  const groups = useMemo(() => groupOrders(rows, today), [rows, today]);

  const columns = useMemo<ColumnDef<ProductionOrder>[]>(
    () => [
      {
        accessorKey: "reference",
        header: t("factory.orders.cols.ref", "Ref"),
        meta: { label: t("factory.orders.cols.ref", "Ref"), phone: "title" },
        cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.reference}</span>,
      },
      {
        id: "product",
        header: t("factory.orders.cols.product", "Product"),
        meta: { label: t("factory.orders.cols.product", "Product") },
        cell: ({ row }) => (
          <span className="block">
            {row.original.output_name}
            <span className="block text-xs text-muted-foreground">{t("factory.recipeVersion", { version: row.original.bom_version, defaultValue: `Recipe version ${row.original.bom_version}` })}</span>
          </span>
        ),
      },
      {
        id: "planned",
        header: t("factory.orders.cols.planned", "Planned"),
        meta: { label: t("factory.orders.cols.planned", "Planned"), numeric: true },
        cell: ({ row }) => `${fmtNumber(row.original.planned_qty)} ${unitLabel(t, row.original.unit)}`,
      },
      {
        id: "goodRejected",
        header: `${t("factory.orders.cols.good", "Good")} / ${t("factory.orders.cols.rejected", "Rejected")}`,
        meta: { label: `${t("factory.orders.cols.good", "Good")} / ${t("factory.orders.cols.rejected", "Rejected")}`, numeric: true },
        cell: ({ row }) => (row.original.good_qty == null ? "–" : `${fmtNumber(row.original.good_qty)} / ${fmtNumber(row.original.scrap_qty ?? 0)}`),
      },
      {
        id: "for",
        header: t("factory.orders.cols.for", "For"),
        meta: { label: t("factory.orders.cols.for", "For") },
        cell: () => t("factory.factoryStock", "Factory stock"),
      },
      {
        id: "when",
        header: `${t("factory.orders.cols.due", "Due")} / ${t("factory.orders.cols.started", "Started")}`,
        meta: { label: `${t("factory.orders.cols.due", "Due")} / ${t("factory.orders.cols.started", "Started")}`, numeric: true, align: "start" },
        cell: ({ row }) => {
          const o = row.original;
          if (o.status === "in_progress" && o.started) return fmtDateTime(o.started.at);
          return o.due_date ? (o.due_date === today ? t("factory.orders.todayDate", { date: fmtDate(o.due_date), defaultValue: `Today, ${fmtDate(o.due_date)}` }) : fmtDate(o.due_date)) : "—";
        },
      },
      {
        accessorKey: "status",
        header: t("factory.orders.cols.status", "Status"),
        meta: { label: t("factory.orders.cols.status", "Status") },
        cell: ({ row }) => <StatusPill tone={ORDER_TONES[row.original.status] ?? "neutral"}>{orderStatusLabel(t, row.original.status)}</StatusPill>,
      },
    ],
    [t, today],
  );

  const handleExport = async () => {
    setExporting(true);
    try {
      const cols: ExcelColumn<ProductionOrder>[] = [
        { header: t("factory.orders.cols.ref", "Ref"), accessor: (o) => o.reference, type: "text", width: 10 },
        { header: t("factory.orders.cols.product", "Product"), accessor: (o) => o.output_name, type: "text", width: 26 },
        { header: t("factory.orders.cols.planned", "Planned"), accessor: (o) => o.planned_qty, type: "number", width: 10 },
        { header: t("factory.orders.cols.good", "Good"), accessor: (o) => o.good_qty ?? "", type: "number", width: 10 },
        { header: t("factory.orders.cols.rejected", "Rejected"), accessor: (o) => o.scrap_qty ?? "", type: "number", width: 10 },
        { header: t("factory.orders.cols.due", "Due"), accessor: (o) => o.due_date ?? "", type: "text", width: 12 },
        { header: t("factory.orders.cols.status", "Status"), accessor: (o) => orderStatusLabel(t, o.status), type: "text", width: 12 },
      ];
      await exportFile({
        filename: "Madar-Production-Orders",
        logoUrl,
        sheets: [{ name: t("factory.orders.title", "Production orders"), title: t("factory.orders.title", "Production orders"), rows: rows as unknown as Record<string, unknown>[], columns: cols as unknown as ExcelColumn<Record<string, unknown>>[] }],
      });
    } catch (e) {
      toastExportError(e);
      throw e;
    } finally {
      setExporting(false);
    }
  };

  const groupTitle = (k: OrderGroupKey) =>
    k === "dueToday" ? t("factory.orders.dueToday", "Due today") : k === "later" ? t("factory.orders.later", "Later") : t("factory.orders.earlier", "Earlier");

  const canCreate = f.at.can(Cap.productionOrdersCreate);

  return (
    <Page>
      <PageHeader
        title={t("factory.orders.title", "Production orders")}
        actions={
          f.factory ? (
            <>
              <ExportButton onExport={handleExport} loading={exporting} disabled={!rows.length} />
              {canCreate ? (
                <Button onClick={() => setNewOpen(true)}>
                  <PlusCircle className="size-4" />
                  {t("factory.orders.new", "New production order")}
                </Button>
              ) : null}
            </>
          ) : undefined
        }
        below={
          f.factory ? (
            <SegmentedControl<Tab>
              value={tab}
              onChange={(v) => filters.set({ tab: v })}
              prefetch="tab"
              aria-label={t("factory.orders.cols.status", "Status")}
              options={[
                { value: "draft", label: t("factory.orders.tabs.draft", "Draft") },
                { value: "in_progress", label: t("factory.orders.tabs.in_progress", "In progress") },
                { value: "done", label: t("factory.orders.tabs.done", "Done") },
                { value: "all", label: t("factory.orders.tabs.all", "All") },
              ]}
            />
          ) : undefined
        }
      />

      {!f.factory && !f.isLoading ? (
        <NoFactory locations={f.locations} />
      ) : groups.length ? (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.key} className="space-y-2">
              <h2 className="flex items-center gap-2 text-sm font-medium">
                {groupTitle(g.key)}
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular">{fmtNumber(g.rows.length)}</span>
              </h2>
              <DataTable
                columns={columns}
                data={g.rows}
                getRowId={(o) => o.id}
                onRowClick={(o) => setOpenId(o.id)}
                hideViewOptions
              />
            </section>
          ))}
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={[]}
          loading={f.isLoading || orders.isLoading}
          error={orders.error ?? f.error}
          onRetry={() => { void orders.refetch(); f.refetch(); }}
          emptyState={<EmptyState icon={ClipboardList} title={t("factory.orders.empty", "No production orders here yet.")} />}
        />
      )}

      <OrderDrawer orderId={openId} onOpenChange={(o) => !o && setOpenId(null)} today={today} />
      {f.factory ? (
        <OrderDialog open={newOpen} onOpenChange={setNewOpen} orgId={f.orgId} factoryId={f.factory.branch_id} onDone={(o) => setOpenId(o.id)} />
      ) : null}
    </Page>
  );
}
