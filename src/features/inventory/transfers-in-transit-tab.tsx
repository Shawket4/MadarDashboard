import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { Truck } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { StatusPill } from "@/components/app/status-pill";
// Generated at integration from the new op id `in_transit`.
import { useInTransit } from "@/data/api/generated/api";
import type { InTransitRow } from "@/data/api/generated/models";
import { useOrgId } from "@/hooks/use-org-id";
import { fmtDateTime, fmtMoney, fmtNumber, fmtUnit } from "@/lib/format";
import { RouteCell } from "./transfers-columns";
import { fmtAgeMinutes } from "./transfers-lib";

/** In transit: one row per line still on the road, with its age; red Overdue past the org's hours. */
export function TransfersInTransitTab({ onOpenTransfer }: { onOpenTransfer: (transferId: string) => void }) {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const q = useInTransit(orgId ?? "", { query: { enabled: !!orgId } });
  const report = q.data;

  const columns = useMemo<ColumnDef<InTransitRow>[]>(
    () => [
      { accessorKey: "reference", header: t("inventory.transfers.reference", "Ref"), meta: { label: t("inventory.transfers.reference", "Ref"), phone: "title" }, cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.reference}</span> },
      { id: "route", header: t("inventory.transfers.direction", "Direction"), meta: { label: t("inventory.transfers.direction", "Direction") }, cell: ({ row }) => <RouteCell from={row.original.source_branch_name} to={row.original.destination_branch_name} /> },
      { accessorKey: "ingredient_name", header: t("inventory.transfers.item", "Item"), meta: { label: t("inventory.transfers.item", "Item") } },
      { id: "open", header: t("inventory.transfers.stillOpen", "Still open"), meta: { label: t("inventory.transfers.stillOpen", "Still open"), numeric: true }, cell: ({ row }) => `${fmtNumber(row.original.qty_open)} ${fmtUnit(row.original.unit)}` },
      { id: "value", header: t("inventory.transfers.value", "Value"), meta: { label: t("inventory.transfers.value", "Value"), numeric: true }, cell: ({ row }) => fmtMoney(row.original.value) },
      { id: "sent", header: t("inventory.transfers.sent", "Sent"), meta: { label: t("inventory.transfers.sent", "Sent"), numeric: true, align: "start" }, cell: ({ row }) => fmtDateTime(row.original.dispatched_at) },
      {
        id: "age",
        header: t("inventory.transfers.age", "Age"),
        meta: { label: t("inventory.transfers.age", "Age"), numeric: true, align: "start" },
        cell: ({ row }) => (
          <span className="flex items-center gap-1.5">
            {row.original.overdue ? <StatusPill tone="danger">{t("inventory.transfers.overdue", "Overdue")}</StatusPill> : null}
            <span className="tabular">{fmtAgeMinutes(t, row.original.age_minutes)}</span>
          </span>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="space-y-2">
      {report ? (
        <p className="text-xs text-muted-foreground">
          {t("inventory.transfers.overdueAfter", { hours: report.overdue_hours, defaultValue: `Overdue after ${report.overdue_hours} hours` })}
        </p>
      ) : null}
      <DataTable
        columns={columns}
        data={report?.rows ?? []}
        loading={q.isLoading}
        error={q.error}
        onRetry={() => void q.refetch()}
        getRowId={(r) => r.line_id}
        onRowClick={(r) => onOpenTransfer(r.transfer_id)}
        emptyState={<EmptyState icon={Truck} title={t("inventory.transfers.nothingInTransit", "Nothing is on the road")} description={t("inventory.transfers.nothingInTransitHint", "Sent transfers that haven't been fully received show up here.")} />}
      />
      {report && report.rows.length ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
          <span>
            {t("inventory.transfers.onTheRoad", { lines: report.lines, transfers: report.transfers, defaultValue: `On the road · ${report.lines} lines in ${report.transfers} transfers` })}
            {report.missing_cost_lines > 0 ? <span className="text-muted-foreground"> · {t("inventory.transfers.missingCost", { count: report.missing_cost_lines, defaultValue: `${report.missing_cost_lines} lines have no cost` })}</span> : null}
          </span>
          <span className="tabular font-medium">{fmtMoney(report.total_value)}</span>
        </div>
      ) : null}
    </div>
  );
}
