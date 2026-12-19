import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { FileBarChart } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Page, PageHeader } from "@/components/app/page";
import { SegmentedControl } from "@/components/app/segmented-control";
import {
  useProductionReportConsumption, useProductionReportCostTrend, useProductionReportOutput, useProductionReportVariance, useProductionReportYield,
} from "@/data/api/generated/api";
import type {
  ConsumptionReportRow, CostTrendReportRow, OutputReportRow, VarianceReportRow, YieldReportRow,
} from "@/data/api/generated/models";
import { useListFilters, tableStateFrom } from "@/data/scope/use-list-filters";
import { useScope } from "@/data/scope/use-scope";
import { useExportLogo } from "@/hooks/use-export-logo";
import { exportFile, toastExportError, type ExcelColumn } from "@/lib/excel";
import { fmtDate, fmtMoney, fmtNumber, fmtPercent } from "@/lib/format";
import { periodParams } from "@/features/inventory/queries";
import { unitLabel } from "./lib";
import { factoryReportsSearch } from "./search";
import { useFactory } from "./use-factory";

type Tab = "yield" | "variance" | "costTrend" | "consumption" | "output";

/** A cost, or "—" with the "no cost" hint: unknown is never shown as 0. */
const costCell = (t: (k: string, d: string) => string, p: number | null | undefined) =>
  p == null ? <span className="text-muted-foreground">— ({t("factory.reports.costMissing", "no cost")})</span> : fmtMoney(p);

export function FactoryReportsPage() {
  const { t } = useTranslation();
  const f = useFactory();
  const { from, to } = useScope();
  const filters = useListFilters(factoryReportsSearch);
  const tab: Tab = filters.values.tab;
  const [exporting, setExporting] = useState(false);
  const logoUrl = useExportLogo();
  // The reports follow the factory the pages work at; the period is the scope's.
  const params = { ...periodParams({ from, to }), branch_id: f.factory?.branch_id };
  const on = (k: Tab) => ({ query: { enabled: !!f.orgId && !!f.factory && tab === k } });
  const org = f.orgId ?? "";
  const yieldQ = useProductionReportYield(org, params, on("yield"));
  const varianceQ = useProductionReportVariance(org, params, on("variance"));
  const trendQ = useProductionReportCostTrend(org, params, on("costTrend"));
  const consQ = useProductionReportConsumption(org, params, on("consumption"));
  const outQ = useProductionReportOutput(org, params, on("output"));

  const c = (key: string, fb: string) => t(`factory.reports.cols.${key}`, fb);
  const qty = (n: number, u: string) => `${fmtNumber(n)} ${unitLabel(t, u)}`;
  const num = (key: string, fb: string) => ({ header: c(key, fb), meta: { label: c(key, fb), numeric: true } });

  const yieldCols = useMemo<ColumnDef<YieldReportRow>[]>(() => [
    { accessorKey: "name", header: c("product", "Product"), meta: { label: c("product", "Product"), phone: "title" } },
    { id: "orders", ...num("orders", "Orders"), cell: ({ row }) => fmtNumber(row.original.orders) },
    { id: "planned", ...num("planned", "Planned"), cell: ({ row }) => qty(row.original.planned, row.original.unit) },
    { id: "good", ...num("good", "Good"), cell: ({ row }) => qty(row.original.good, row.original.unit) },
    { id: "scrap", ...num("scrap", "Rejected"), cell: ({ row }) => qty(row.original.scrap, row.original.unit) },
    { id: "yield", ...num("yield", "Yield"), cell: ({ row }) => fmtPercent(row.original.yield_ratio) },
    { id: "scrapRate", ...num("scrapRate", "Scrap rate"), cell: ({ row }) => fmtPercent(row.original.scrap_rate) },
    { id: "totalCost", ...num("totalCost", "Total cost"), cell: ({ row }) => costCell(t, row.original.total_cost) },
    { id: "avg", ...num("avgUnitCost", "Average unit cost"), cell: ({ row }) => costCell(t, row.original.avg_unit_cost) },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t]);
  const varianceCols = useMemo<ColumnDef<VarianceReportRow>[]>(() => [
    { accessorKey: "output_name", header: c("product", "Product"), meta: { label: c("product", "Product"), phone: "title" } },
    { accessorKey: "name", header: c("ingredient", "Ingredient"), meta: { label: c("ingredient", "Ingredient") } },
    { id: "orders", ...num("orders", "Orders"), cell: ({ row }) => fmtNumber(row.original.orders) },
    { id: "expected", ...num("expected", "Expected"), cell: ({ row }) => qty(row.original.expected, row.original.unit) },
    { id: "actual", ...num("actual", "Used"), cell: ({ row }) => qty(row.original.actual, row.original.unit) },
    { id: "variance", ...num("variance", "Difference"), cell: ({ row }) => `${row.original.variance > 0 ? "+" : ""}${qty(row.original.variance, row.original.unit)}` },
    { id: "value", ...num("varianceValue", "Difference value"), cell: ({ row }) => (row.original.variance_value == null ? "—" : fmtMoney(row.original.variance_value, { signed: true })) },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t]);
  const trendCols = useMemo<ColumnDef<CostTrendReportRow>[]>(() => [
    { accessorKey: "reference", header: c("ref", "Ref"), meta: { label: c("ref", "Ref"), phone: "title" }, cell: ({ row }) => <span className="font-mono">{row.original.reference}</span> },
    { accessorKey: "name", header: c("product", "Product"), meta: { label: c("product", "Product") } },
    { id: "completed", header: c("completed", "Completed"), meta: { label: c("completed", "Completed"), numeric: true, align: "start" }, cell: ({ row }) => fmtDate(row.original.completed_on) },
    { id: "good", ...num("good", "Good"), cell: ({ row }) => qty(row.original.good_qty, row.original.unit) },
    { id: "unitCost", ...num("unitCost", "Unit cost"), cell: ({ row }) => costCell(t, row.original.cost_missing ? null : row.original.unit_cost) },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t]);
  const consCols = useMemo<ColumnDef<ConsumptionReportRow>[]>(() => [
    { accessorKey: "name", header: c("ingredient", "Ingredient"), meta: { label: c("ingredient", "Ingredient"), phone: "title" } },
    { id: "qty", ...num("qty", "Quantity"), cell: ({ row }) => qty(row.original.qty, row.original.unit) },
    { id: "value", ...num("value", "Value"), cell: ({ row }) => costCell(t, row.original.value) },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t]);
  const outCols = useMemo<ColumnDef<OutputReportRow>[]>(() => [
    { id: "day", header: c("day", "Day"), meta: { label: c("day", "Day"), numeric: true, align: "start" }, cell: ({ row }) => fmtDate(row.original.day) },
    { accessorKey: "name", header: c("product", "Product"), meta: { label: c("product", "Product"), phone: "title" } },
    { id: "good", ...num("good", "Good"), cell: ({ row }) => qty(row.original.good_qty, row.original.unit) },
    { id: "value", ...num("value", "Value"), cell: ({ row }) => costCell(t, row.original.value) },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const title = t(`factory.reports.tabs.${tab}`, tab);
      const sheet = <R,>(rows: R[], cols: ExcelColumn<R>[]) => ({ name: title, title, rows: rows as unknown as Record<string, unknown>[], columns: cols as unknown as ExcelColumn<Record<string, unknown>>[] });
      let s;
      if (tab === "yield") s = sheet<YieldReportRow>(yieldQ.data ?? [], [
        { header: c("product", "Product"), accessor: (r) => r.name, type: "text", width: 26 },
        { header: c("orders", "Orders"), accessor: (r) => r.orders, type: "integer" },
        { header: c("planned", "Planned"), accessor: (r) => r.planned, type: "number" },
        { header: c("good", "Good"), accessor: (r) => r.good, type: "number" },
        { header: c("scrap", "Rejected"), accessor: (r) => r.scrap, type: "number" },
        { header: c("yield", "Yield"), accessor: (r) => r.yield_ratio, type: "percent" },
        { header: c("scrapRate", "Scrap rate"), accessor: (r) => r.scrap_rate, type: "percent" },
        { header: c("totalCost", "Total cost"), accessor: (r) => r.total_cost ?? "", type: "money" },
      ]);
      else if (tab === "variance") s = sheet<VarianceReportRow>(varianceQ.data ?? [], [
        { header: c("product", "Product"), accessor: (r) => r.output_name, type: "text", width: 26 },
        { header: c("ingredient", "Ingredient"), accessor: (r) => r.name, type: "text", width: 26 },
        { header: c("expected", "Expected"), accessor: (r) => r.expected, type: "number" },
        { header: c("actual", "Used"), accessor: (r) => r.actual, type: "number" },
        { header: c("variance", "Difference"), accessor: (r) => r.variance, type: "number" },
        { header: c("varianceValue", "Difference value"), accessor: (r) => r.variance_value ?? "", type: "money" },
      ]);
      else if (tab === "costTrend") s = sheet<CostTrendReportRow>(trendQ.data ?? [], [
        { header: c("ref", "Ref"), accessor: (r) => r.reference, type: "text", width: 10 },
        { header: c("product", "Product"), accessor: (r) => r.name, type: "text", width: 26 },
        { header: c("completed", "Completed"), accessor: (r) => r.completed_on, type: "text", width: 14 },
        { header: c("good", "Good"), accessor: (r) => r.good_qty, type: "number" },
        { header: c("unitCost", "Unit cost"), accessor: (r) => (r.cost_missing ? "" : (r.unit_cost ?? "")), type: "money" },
      ]);
      else if (tab === "consumption") s = sheet<ConsumptionReportRow>(consQ.data ?? [], [
        { header: c("ingredient", "Ingredient"), accessor: (r) => r.name, type: "text", width: 26 },
        { header: c("qty", "Quantity"), accessor: (r) => r.qty, type: "number" },
        { header: c("value", "Value"), accessor: (r) => r.value ?? "", type: "money" },
      ]);
      else s = sheet<OutputReportRow>(outQ.data ?? [], [
        { header: c("day", "Day"), accessor: (r) => r.day, type: "text", width: 14 },
        { header: c("product", "Product"), accessor: (r) => r.name, type: "text", width: 26 },
        { header: c("good", "Good"), accessor: (r) => r.good_qty, type: "number" },
        { header: c("value", "Value"), accessor: (r) => r.value ?? "", type: "money" },
      ]);
      await exportFile({ filename: "Madar-Factory-Report", logoUrl, sheets: [s] });
    } catch (e) {
      toastExportError(e);
      throw e;
    } finally {
      setExporting(false);
    }
  };

  const empty = <EmptyState icon={FileBarChart} title={t("factory.reports.empty", "No completed production orders in this period.")} />;
  const common = { urlState: tableStateFrom(filters), emptyState: empty, hideViewOptions: true } as const;
  const current = { yield: yieldQ, variance: varianceQ, costTrend: trendQ, consumption: consQ, output: outQ }[tab];
  const count = (current.data as unknown[] | undefined)?.length ?? 0;

  return (
    <Page>
      <PageHeader
        title={t("factory.reports.title", "Factory reports")}
        actions={<ExportButton onExport={handleExport} loading={exporting} disabled={!count} />}
        below={
          <SegmentedControl<Tab>
            value={tab}
            onChange={(v) => filters.set({ tab: v })}
            prefetch="tab"
            aria-label={t("factory.reports.title", "Factory reports")}
            options={(["yield", "variance", "costTrend", "consumption", "output"] as const).map((k) => ({ value: k, label: t(`factory.reports.tabs.${k}`, k) }))}
          />
        }
      />
      {tab === "yield" ? <DataTable columns={yieldCols} data={yieldQ.data ?? []} loading={yieldQ.isLoading} error={yieldQ.error} onRetry={() => void yieldQ.refetch()} getRowId={(r) => r.output_item_id} {...common} /> : null}
      {tab === "variance" ? <DataTable columns={varianceCols} data={varianceQ.data ?? []} loading={varianceQ.isLoading} error={varianceQ.error} onRetry={() => void varianceQ.refetch()} getRowId={(r) => `${r.output_item_id}:${r.org_ingredient_id}`} {...common} /> : null}
      {tab === "costTrend" ? <DataTable columns={trendCols} data={trendQ.data ?? []} loading={trendQ.isLoading} error={trendQ.error} onRetry={() => void trendQ.refetch()} getRowId={(r) => r.order_id} {...common} /> : null}
      {tab === "consumption" ? <DataTable columns={consCols} data={consQ.data ?? []} loading={consQ.isLoading} error={consQ.error} onRetry={() => void consQ.refetch()} getRowId={(r) => r.org_ingredient_id} {...common} /> : null}
      {tab === "output" ? <DataTable columns={outCols} data={outQ.data ?? []} loading={outQ.isLoading} error={outQ.error} onRetry={() => void outQ.refetch()} getRowId={(r) => `${r.day}:${r.output_item_id}`} {...common} /> : null}
    </Page>
  );
}
