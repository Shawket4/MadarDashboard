import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { Receipt } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
// useInternalCharges: generated at integration from op `internal_charges`.
import { useInternalCharges } from "@/data/api/generated/api";
import type { InternalChargeRow } from "@/data/api/generated/models";
import { useOrgId } from "@/hooks/use-org-id";
import { useScope } from "@/data/scope/use-scope";
import { fmtMoney } from "@/lib/format";
import { periodParams } from "./queries";
import { RouteCell } from "./transfers-columns";

/** Internal charges (cost + markup only): what each sender supplied the others at its internal price. The period is the app's. */
export function TransfersChargesTab() {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const { from, to } = useScope();
  const q = useInternalCharges(orgId ?? "", periodParams({ from, to }), { query: { enabled: !!orgId } });
  const rows = q.data ?? [];
  const totals = rows.reduce((a, r) => ({ cost: a.cost + r.value_at_cost, charge: a.charge + r.charge, margin: a.margin + r.margin }), { cost: 0, charge: 0, margin: 0 });

  const columns = useMemo<ColumnDef<InternalChargeRow>[]>(
    () => [
      { id: "route", header: t("inventory.transfers.direction", "Direction"), meta: { label: t("inventory.transfers.direction", "Direction"), phone: "title" }, cell: ({ row }) => <RouteCell from={row.original.source_branch_name} to={row.original.destination_branch_name} /> },
      { id: "cost", header: t("inventory.transfers.atCost", "At cost"), meta: { label: t("inventory.transfers.atCost", "At cost"), numeric: true }, cell: ({ row }) => fmtMoney(row.original.value_at_cost) },
      { id: "charge", header: t("inventory.transfers.internalPrice", "Internal price"), meta: { label: t("inventory.transfers.internalPrice", "Internal price"), numeric: true }, cell: ({ row }) => fmtMoney(row.original.charge) },
      { id: "margin", header: t("inventory.transfers.margin", "Margin"), meta: { label: t("inventory.transfers.margin", "Margin"), numeric: true }, cell: ({ row }) => fmtMoney(row.original.margin) },
    ],
    [t],
  );

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">{t("inventory.transfers.internalChargesHint", "What each place supplied the others at its internal price, counted on what was received. Stock stays at cost.")}</p>
      <DataTable
        columns={columns}
        data={rows}
        loading={q.isLoading}
        error={q.error}
        onRetry={() => void q.refetch()}
        getRowId={(r) => `${r.source_branch_id}:${r.destination_branch_id}`}
        emptyState={<EmptyState icon={Receipt} title={t("inventory.transfers.noInternalCharges", "No internal charges in this period")} />}
      />
      {rows.length ? (
        <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted px-3 py-2 text-sm font-medium">
          <span className="tabular">{fmtMoney(totals.cost)}</span>
          <span className="tabular">{fmtMoney(totals.charge)}</span>
          <span className="tabular">{fmtMoney(totals.margin)}</span>
        </div>
      ) : null}
    </div>
  );
}
