import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { CalendarRange } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { Page, PageHeader } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/toast";
import { createProductionOrder, useGetProductionPlan } from "@/data/api/generated/api";
import type { ProductionPlanRow } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { Cap } from "@/generated/capabilities";
import { useAttemptKeys } from "@/lib/attempt-key";
import { fmtNumber } from "@/lib/format";
import { NoFactory } from "./no-factory";
import { invalidateFactory, planDrafts, unitLabel } from "./lib";
import { useFactory } from "./use-factory";

export function PlanPage() {
  const { t } = useTranslation();
  const f = useFactory();
  const keys = useAttemptKeys();
  const factoryId = f.factory?.branch_id ?? "";
  const plan = useGetProductionPlan(factoryId, { query: { enabled: !!factoryId } });
  const rows = useMemo(() => plan.data ?? [], [plan.data]);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const canCreate = f.at.can(Cap.productionOrdersCreate);

  const toggle = (id: string, on: boolean) => setTicked((p) => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n; });
  const drafts = planDrafts(rows, ticked);

  const create = async () => {
    setBusy(true);
    let made = 0;
    try {
      // One draft per ticked row; a retry of the same row is the same order (its client_ref).
      for (const d of drafts) {
        const act = { factoryId, ...d };
        await createProductionOrder(factoryId, { ...d, client_ref: keys.keyFor(act) });
        keys.settle(act);
        made += 1;
        setTicked((p) => { const n = new Set(p); n.delete(d.output_item_id); return n; });
      }
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      if (made) {
        toast.success(t("factory.plan.created", { count: made, defaultValue: `${made} draft orders created` }));
        await invalidateFactory();
      }
      setBusy(false);
    }
  };

  const columns = useMemo<ColumnDef<ProductionPlanRow>[]>(
    () => [
      ...(canCreate ? [{
        id: "select",
        header: "",
        meta: { label: "" },
        cell: ({ row }) => (
          <Checkbox
            checked={ticked.has(row.original.output_item_id)}
            onCheckedChange={(v) => toggle(row.original.output_item_id, v === true)}
            aria-label={row.original.name}
            onClick={(e) => e.stopPropagation()}
          />
        ),
      } satisfies ColumnDef<ProductionPlanRow>] : []),
      { accessorKey: "name", header: t("factory.plan.cols.product", "Product"), meta: { label: t("factory.plan.cols.product", "Product"), phone: "title" } },
      { id: "onHand", header: t("factory.plan.cols.onHand", "On hand"), meta: { label: t("factory.plan.cols.onHand", "On hand"), numeric: true }, cell: ({ row: { original: r } }) => `${fmtNumber(r.on_hand)} ${unitLabel(t, r.unit)}` },
      { id: "par", header: t("factory.plan.cols.par", "Stock level"), meta: { label: t("factory.plan.cols.par", "Stock level"), numeric: true }, cell: ({ row: { original: r } }) => `${fmtNumber(Math.max(r.par_min, r.par_max ?? 0))} ${unitLabel(t, r.unit)}` },
      { id: "requests", header: t("factory.plan.cols.requests", "Requested"), meta: { label: t("factory.plan.cols.requests", "Requested"), numeric: true }, cell: ({ row: { original: r } }) => fmtNumber(r.open_requests) },
      { id: "planned", header: t("factory.plan.cols.planned", "Planned"), meta: { label: t("factory.plan.cols.planned", "Planned"), numeric: true }, cell: ({ row: { original: r } }) => fmtNumber(r.planned) },
      { id: "need", header: t("factory.plan.cols.need", "Need"), meta: { label: t("factory.plan.cols.need", "Need"), numeric: true }, cell: ({ row: { original: r } }) => fmtNumber(r.need) },
      { id: "batches", header: t("factory.plan.cols.batches", "Batches"), meta: { label: t("factory.plan.cols.batches", "Batches"), numeric: true }, cell: ({ row: { original: r } }) => fmtNumber(r.batches) },
      { id: "suggested", header: t("factory.plan.cols.suggested", "Suggested"), meta: { label: t("factory.plan.cols.suggested", "Suggested"), numeric: true }, cell: ({ row: { original: r } }) => <span className="font-medium">{fmtNumber(r.suggested)} {unitLabel(t, r.unit)}</span> },
      {
        id: "ingredients", header: t("factory.plan.cols.ingredients", "Ingredients"), meta: { label: t("factory.plan.cols.ingredients", "Ingredients") },
        cell: ({ row: { original: r } }) => r.shortages.length
          ? <span className="text-[color-mix(in_oklab,var(--color-destructive)_50%,var(--color-foreground))]">{r.shortages.map((s) => t("factory.plan.shortLine", { name: s.name, qty: `${fmtNumber(s.short)} ${unitLabel(t, s.unit)}`, defaultValue: `short: ${s.name} ${fmtNumber(s.short)} ${unitLabel(t, s.unit)}` })).join(" · ")}</span>
          : t("factory.plan.enough", "Enough"),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, ticked, canCreate],
  );

  return (
    <Page>
      <PageHeader
        title={t("factory.plan.title", "Plan")}
        description={t("factory.plan.hint", "Suggestions from requests and stock levels. Nothing is made until you create an order.")}
        actions={f.factory && canCreate ? (
          <Button loading={busy} disabled={!drafts.length} onClick={() => void create()}>{t("factory.plan.createDrafts", "Create draft orders")}</Button>
        ) : undefined}
      />
      {!f.factory && !f.isLoading ? (
        <NoFactory locations={f.locations} />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          loading={f.isLoading || plan.isLoading}
          error={plan.error ?? f.error}
          onRetry={() => { void plan.refetch(); f.refetch(); }}
          getRowId={(r) => r.output_item_id}
          hideViewOptions
          emptyState={<EmptyState icon={CalendarRange} title={t("factory.plan.empty", "Nothing to make. Stock covers the requests and stock levels.")} />}
        />
      )}
    </Page>
  );
}
