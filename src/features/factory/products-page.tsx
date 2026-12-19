import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowRightLeft, Layers, PlusCircle } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Page, PageHeader } from "@/components/app/page";
import { StatusPill } from "@/components/app/status-pill";
import { Button } from "@/components/ui/button";
import { useListProductionBoms, useListProductionProducts } from "@/data/api/generated/api";
import type { ProductionProduct } from "@/data/api/generated/models";
import { useAuthz } from "@/data/authz/use-authz";
import { useListFilters, tableStateFrom } from "@/data/scope/use-list-filters";
import { Cap } from "@/generated/capabilities";
import { useExportLogo } from "@/hooks/use-export-logo";
import { exportFile, toastExportError, type ExcelColumn } from "@/lib/excel";
import { fmtMoney, fmtNumber } from "@/lib/format";
import { BomEditor } from "./bom-editor";
import { MoveRecipeDialog } from "./move-recipe-dialog";
import { NewProductDialog } from "./new-product-dialog";
import { prepItemIds, productKind, unitLabel } from "./lib";
import { productsSearch } from "./search";
import { useFactory } from "./use-factory";

export function ProductsPage() {
  const { t } = useTranslation();
  const { can } = useAuthz();
  const f = useFactory();
  const filters = useListFilters(productsSearch);
  const canEdit = can(Cap.productionBomsEdit);
  const [editing, setEditing] = useState<ProductionProduct | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const logoUrl = useExportLogo();

  const factoryId = f.factory?.branch_id ?? null;
  const products = useListProductionProducts(f.orgId ?? "", { branch_id: factoryId ?? undefined }, { query: { enabled: !!f.orgId } });
  // Active recipes tell which products are prep items (used in another recipe).
  const boms = useListProductionBoms(f.orgId ?? "", {}, { query: { enabled: !!f.orgId } });
  const prep = useMemo(() => prepItemIds(boms.data ?? []), [boms.data]);
  const rows = useMemo(() => products.data ?? [], [products.data]);
  const existing = useMemo(() => new Set(rows.map((p) => p.org_ingredient_id)), [rows]);
  const kindLabel = (p: ProductionProduct) =>
    productKind(p, prep) === "prep" ? t("factory.kind.prep", "Prep item") : t("factory.kind.finished", "Finished product");

  const columns = useMemo<ColumnDef<ProductionProduct>[]>(
    () => [
      { accessorKey: "name", header: t("factory.products.cols.product", "Product"), meta: { label: t("factory.products.cols.product", "Product"), phone: "title" } },
      { id: "kind", header: t("factory.products.cols.kind", "Kind"), meta: { label: t("factory.products.cols.kind", "Kind") }, cell: ({ row }) => kindLabel(row.original) },
      {
        id: "batch", header: t("factory.products.cols.batchMakes", "One batch makes"),
        meta: { label: t("factory.products.cols.batchMakes", "One batch makes"), numeric: true },
        cell: ({ row }) => (row.original.active_bom ? `${fmtNumber(row.original.active_bom.output_qty)} ${unitLabel(t, row.original.unit)}` : "—"),
      },
      {
        id: "extra", header: t("factory.products.cols.extraCost", "Extra cost per batch"),
        meta: { label: t("factory.products.cols.extraCost", "Extra cost per batch"), numeric: true },
        cell: ({ row }) => (row.original.active_bom ? fmtMoney(row.original.active_bom.extra_cost_per_batch) : "—"),
      },
      {
        id: "shelf", header: t("factory.products.cols.shelfLife", "Shelf life"),
        meta: { label: t("factory.products.cols.shelfLife", "Shelf life"), numeric: true, align: "start" },
        cell: ({ row }) => row.original.shelf_life_days
          ? t("factory.products.shelfLifeDays", { count: row.original.shelf_life_days, defaultValue: `${row.original.shelf_life_days} days` })
          : t("factory.products.noShelfLife", "None"),
      },
      {
        id: "recipe", header: t("factory.products.cols.recipe", "Recipe"),
        meta: { label: t("factory.products.cols.recipe", "Recipe") },
        cell: ({ row }) => row.original.active_bom
          ? <StatusPill tone="success">{t("factory.products.versionActive", { version: row.original.active_bom.version, defaultValue: `Version ${row.original.active_bom.version} · active` })}</StatusPill>
          : <span className="text-muted-foreground">{t("factory.products.noRecipe", "No recipe yet")}</span>,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, prep],
  );

  const handleExport = async () => {
    setExporting(true);
    try {
      const cols: ExcelColumn<ProductionProduct>[] = [
        { header: t("factory.products.cols.product", "Product"), accessor: (p) => p.name, type: "text", width: 26 },
        { header: t("factory.products.cols.kind", "Kind"), accessor: (p) => kindLabel(p), type: "text", width: 18 },
        { header: t("factory.products.cols.batchMakes", "One batch makes"), accessor: (p) => p.active_bom?.output_qty ?? "", type: "number", width: 14 },
        { header: t("factory.products.cols.extraCost", "Extra cost per batch"), accessor: (p) => p.active_bom?.extra_cost_per_batch ?? "", type: "money", width: 16 },
        { header: t("factory.products.cols.shelfLife", "Shelf life"), accessor: (p) => p.shelf_life_days ?? "", type: "number", width: 10 },
        { header: t("factory.products.cols.recipe", "Recipe"), accessor: (p) => p.active_bom?.version ?? "", type: "number", width: 10 },
      ];
      await exportFile({
        filename: "Madar-Factory-Products", logoUrl,
        sheets: [{ name: t("factory.products.title", "Products and BOMs"), title: t("factory.products.title", "Products and BOMs"), rows: rows as unknown as Record<string, unknown>[], columns: cols as unknown as ExcelColumn<Record<string, unknown>>[] }],
      });
    } catch (e) {
      toastExportError(e);
      throw e;
    } finally {
      setExporting(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title={t("factory.products.title", "Products and BOMs")}
        actions={
          <>
            <ExportButton onExport={handleExport} loading={exporting} disabled={!rows.length} />
            {canEdit ? (
              <>
                <Button variant="outline" onClick={() => setMoveOpen(true)}>
                  <ArrowRightLeft className="size-4" />
                  {t("factory.products.moveRecipe", "Move a recipe to the factory")}
                </Button>
                <Button onClick={() => setNewOpen(true)}>
                  <PlusCircle className="size-4" />
                  {t("factory.products.new", "New product")}
                </Button>
              </>
            ) : null}
          </>
        }
      />
      <DataTable
        columns={columns}
        data={rows}
        loading={products.isLoading}
        error={products.error}
        onRetry={() => void products.refetch()}
        getRowId={(p) => p.org_ingredient_id}
        onRowClick={(p) => setEditing(p)}
        searchPlaceholder={t("common.search", "Search")}
        urlState={tableStateFrom(filters)}
        emptyState={<EmptyState icon={Layers} title={t("factory.products.noRecipe", "No recipe yet")} description={t("factory.products.newHint", "A product is an item in the catalog that the factory makes. Pick an existing item or create one.")} />}
      />
      <BomEditor product={editing} orgId={f.orgId} factoryId={factoryId} onOpenChange={(o) => !o && setEditing(null)} />
      <NewProductDialog open={newOpen} onOpenChange={setNewOpen} orgId={f.orgId} excludeIds={existing} onPicked={setEditing} />
      <MoveRecipeDialog open={moveOpen} onOpenChange={setMoveOpen} orgId={f.orgId} excludeIds={existing} />
    </Page>
  );
}
