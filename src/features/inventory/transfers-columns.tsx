import type { ColumnDef } from "@tanstack/react-table";
import type { TFunction } from "i18next";
import { ArrowRight, Factory, Warehouse } from "lucide-react";

import { StatusPill } from "@/components/app/status-pill";
import { OverflowText } from "@/components/ui/overflow-text";
import type { StockTransfer } from "@/data/api/generated/models";
import { fmtDateTime, fmtMoney, fmtNumber, fmtUnit } from "@/lib/format";
import { acceptingBranchId, transferPill, transferPillLabel } from "./transfers-lib";

export const lineSummary = (tr: StockTransfer) =>
  tr.lines.length === 1
    ? `${tr.lines[0].ingredient_name} · ${fmtNumber(tr.lines[0].qty_requested ?? tr.lines[0].qty_sent)} ${fmtUnit(tr.lines[0].unit)}`
    : tr.lines.map((l) => l.ingredient_name).join(", ");

/** Factory and warehouse get an icon; a branch none. */
export function KindIcon({ kind, className = "size-3.5 text-muted-foreground" }: { kind?: string | null; className?: string }) {
  return kind === "factory" ? <Factory className={className} /> : kind === "warehouse" ? <Warehouse className={className} /> : null;
}

export function RouteCell({ from, to, fromKind, toKind, sub }: { from: string; to: string; fromKind?: string | null; toKind?: string | null; sub?: string }) {
  return (
    <span className="block">
      <span className="flex items-center gap-1.5 text-sm">
        <KindIcon kind={fromKind} />
        {from}
        <ArrowRight className="size-3.5 text-muted-foreground rtl:rotate-180" />
        <KindIcon kind={toKind} />
        {to}
      </span>
      {sub ? <span className="block text-xs text-muted-foreground">{sub}</span> : null}
    </span>
  );
}

const routeOf = (tr: StockTransfer, sub?: string) => (
  <RouteCell from={tr.source_branch_name} to={tr.destination_branch_name} fromKind={tr.source_kind} toKind={tr.destination_kind} sub={sub} />
);

/** "Requested by {loc} · date" / "Proposed by …" ("by you" when it's yours). */
export function startedLine(t: TFunction, tr: StockTransfer, mine: Set<string>): string {
  const proposed = tr.initiated_by === "source";
  const startBranch = proposed ? tr.source_branch_id : tr.destination_branch_id;
  const loc = proposed ? tr.source_branch_name : tr.destination_branch_name;
  const by = mine.has(startBranch) && !mine.has(acceptingBranchId(tr))
    ? (proposed ? t("inventory.transfers.proposedByYou", "Proposed by you") : t("inventory.transfers.requestedByYou", "Requested by you"))
    : (proposed
      ? t("inventory.transfers.proposedByLoc", { location: loc, defaultValue: `Proposed by ${loc}` })
      : t("inventory.transfers.requestedByLoc", { location: loc, defaultValue: `Requested by ${loc}` }));
  return `${by} · ${fmtDateTime((tr.requested ?? tr.created).at)}`;
}

const valueCol = (t: TFunction): ColumnDef<StockTransfer> => ({
  id: "value",
  header: t("inventory.transfers.value", "Value"),
  meta: { label: t("inventory.transfers.value", "Value"), numeric: true },
  cell: ({ row }) => fmtMoney(row.original.value),
});

const refCol = (t: TFunction): ColumnDef<StockTransfer> => ({
  accessorKey: "reference",
  header: t("inventory.transfers.reference", "Ref"),
  meta: { label: t("inventory.transfers.reference", "Ref"), phone: "title" },
  cell: ({ row }) => <span className="font-mono text-sm font-medium">{row.original.reference}</span>,
});

const itemsCol = (t: TFunction): ColumnDef<StockTransfer> => ({
  id: "items",
  header: t("inventory.transfers.items", "Items"),
  meta: { label: t("inventory.transfers.items", "Items") },
  cell: ({ row }) => <OverflowText lines={1} className="max-w-72 text-sm">{lineSummary(row.original)}</OverflowText>,
});

const statusCol = (t: TFunction, approverTag: boolean): ColumnDef<StockTransfer> => ({
  accessorKey: "status",
  header: t("common.status", "Status"),
  meta: { label: t("common.status", "Status") },
  cell: ({ row }) => {
    const p = transferPill(row.original);
    return (
      <span className="flex flex-wrap items-center gap-1.5">
        <StatusPill tone={p.tone}>{transferPillLabel(t, row.original)}</StatusPill>
        {approverTag && row.original.approval_needed ? <StatusPill tone="warning">{t("inventory.transfers.needsApprover", "Needs approver")}</StatusPill> : null}
      </span>
    );
  },
});

/** Requests: Ref, Direction (+ who started it), Items, Value, Status (+ Needs approver). */
export const requestsColumns = (t: TFunction, mine: Set<string>): ColumnDef<StockTransfer>[] => [
  refCol(t),
  { id: "route", header: t("inventory.transfers.direction", "Direction"), meta: { label: t("inventory.transfers.direction", "Direction") }, cell: ({ row }) => routeOf(row.original, startedLine(t, row.original, mine)) },
  itemsCol(t),
  valueCol(t),
  statusCol(t, true),
];

/** Being prepared: Ref, Accepted, Direction, Items, Value, Status. */
export const preparingColumns = (t: TFunction): ColumnDef<StockTransfer>[] => [
  refCol(t),
  {
    id: "accepted",
    header: t("inventory.transfers.acceptedCol", "Accepted"),
    meta: { label: t("inventory.transfers.acceptedCol", "Accepted"), numeric: true, align: "start" },
    cell: ({ row }) => fmtDateTime((row.original.accepted ?? row.original.created).at),
  },
  { id: "route", header: t("inventory.transfers.direction", "Direction"), meta: { label: t("inventory.transfers.direction", "Direction") }, cell: ({ row }) => routeOf(row.original) },
  itemsCol(t),
  valueCol(t),
  statusCol(t, false),
];

/** Received / All: today's list, with the new pill words. */
export const listColumns = (t: TFunction): ColumnDef<StockTransfer>[] => [
  refCol(t),
  {
    id: "date",
    header: t("common.date", "Date"),
    meta: { label: t("common.date", "Date"), numeric: true, align: "start" },
    cell: ({ row }) => fmtDateTime((row.original.received ?? row.original.dispatched ?? row.original.created).at),
  },
  { id: "route", header: t("inventory.transfers.direction", "Direction"), meta: { label: t("inventory.transfers.direction", "Direction") }, cell: ({ row }) => routeOf(row.original) },
  itemsCol(t),
  statusCol(t, false),
];
