import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowLeftRight } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { StatusPill } from "@/components/app/status-pill";
import { Button } from "@/components/ui/button";
import type { TransferDifference, TransferDifferenceRow } from "@/data/api/generated/models";
// useListTransferDifferenceReviews: generated at integration from `list_transfer_difference_reviews`.
import { useListTransferDifferenceReviews, useTransferDifferences } from "@/data/api/generated/api";
import { useOrgId } from "@/hooks/use-org-id";
import { useScope } from "@/data/scope/use-scope";
import { fmtDateTime, fmtMoney, fmtNumber, fmtUnit } from "@/lib/format";
import { periodParams } from "./queries";
import { RouteCell } from "./transfers-columns";
import { signedQty } from "./transfers-lib";
import { TransferSettleDialog } from "./transfer-settle-dialog";

const RES_KEY: Record<string, string> = { loss: "loss", resend: "resend", not_sent: "notSent", sender_correction: "senderCorrection", keep: "keep" };

/** "Lost · driver pays", "Never left the store", "Sender's count" … */
export function settledAs(t: ReturnType<typeof useTranslation>["t"], d: Pick<TransferDifference, "resolution" | "charged_to" | "source_branch_name">): string {
  if (!d.resolution) return "—";
  const word = t(`inventory.transfers.resolution.${RES_KEY[d.resolution] ?? "keep"}`, { from: d.source_branch_name, defaultValue: d.resolution });
  if (d.resolution === "loss" && d.charged_to) {
    const who = t(`inventory.transfers.chargedTo.${d.charged_to}`, { source: "Sender", destination: "Receiver", carrier: "Driver" }[d.charged_to] ?? d.charged_to);
    return t("inventory.transfers.lostCharged", { who, defaultValue: `Lost · ${who} pays` });
  }
  return word;
}

/** Differences: the review list (with Settle…) when the org's review switch is on, else today's report. */
export function TransfersDifferencesTab({ review, canResolve }: { review: boolean; canResolve: (d: TransferDifference) => boolean }) {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const { from, to } = useScope();
  const [settling, setSettling] = useState<TransferDifference | null>(null);
  // Open differences always show, whatever the period; settled ones follow the period.
  const openRows = useListTransferDifferenceReviews(orgId ?? "", { state: "open" }, { query: { enabled: !!orgId && review } });
  const doneRows = useListTransferDifferenceReviews(orgId ?? "", { state: "resolved", ...periodParams({ from, to }) }, { query: { enabled: !!orgId && review } });
  const reviews = {
    data: [...(openRows.data ?? []), ...(doneRows.data ?? [])],
    isLoading: openRows.isLoading || doneRows.isLoading,
    error: openRows.error ?? doneRows.error,
    refetch: () => Promise.all([openRows.refetch(), doneRows.refetch()]),
  };
  const old = useTransferDifferences(orgId ?? "", periodParams({ from, to }), { query: { enabled: !!orgId && !review } });

  const reviewColumns = useMemo<ColumnDef<TransferDifference>[]>(
    () => [
      { accessorKey: "reference", header: t("inventory.transfers.reference", "Ref"), meta: { label: t("inventory.transfers.reference", "Ref"), phone: "title" }, cell: ({ row }) => <span className="font-mono text-sm">{row.original.reference}</span> },
      { id: "closed", header: t("inventory.transfers.closedCol", "Closed"), meta: { label: t("inventory.transfers.closedCol", "Closed"), numeric: true, align: "start" }, cell: ({ row }) => fmtDateTime(row.original.closed_at) },
      { id: "route", header: t("inventory.transfers.direction", "Direction"), meta: { label: t("inventory.transfers.direction", "Direction") }, cell: ({ row }) => <RouteCell from={row.original.source_branch_name} to={row.original.destination_branch_name} /> },
      { accessorKey: "ingredient_name", header: t("inventory.transfers.item", "Item"), meta: { label: t("inventory.transfers.item", "Item") } },
      { id: "diff", header: t("inventory.transfers.difference", "Difference"), meta: { label: t("inventory.transfers.difference", "Difference"), numeric: true }, cell: ({ row }) => signedQty(row.original.difference, row.original.unit) },
      { id: "value", header: t("inventory.transfers.value", "Value"), meta: { label: t("inventory.transfers.value", "Value"), numeric: true }, cell: ({ row }) => fmtMoney(row.original.value, { signed: true }) },
      {
        id: "state",
        header: t("inventory.transfers.state", "State"),
        meta: { label: t("inventory.transfers.state", "State") },
        cell: ({ row }) => row.original.state === "open"
          ? <StatusPill tone="warning">{t("inventory.transfers.stateOpen", "Open")}</StatusPill>
          : <StatusPill tone="success">{t("inventory.transfers.stateSettled", "Settled")}</StatusPill>,
      },
      {
        id: "settledAs",
        header: t("inventory.transfers.settledAs", "Settled as"),
        meta: { label: t("inventory.transfers.settledAs", "Settled as") },
        cell: ({ row }) => row.original.state === "open"
          ? (canResolve(row.original)
            ? <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setSettling(row.original); }}>{t("inventory.transfers.settle", "Settle…")}</Button>
            : "—")
          : settledAs(t, row.original),
      },
    ],
    [t, canResolve],
  );

  const oldColumns = useMemo<ColumnDef<TransferDifferenceRow>[]>(
    () => [
      { accessorKey: "reference", header: t("inventory.transfers.reference", "Ref"), meta: { label: t("inventory.transfers.reference", "Ref"), phone: "title" }, cell: ({ row }) => <span className="font-mono text-sm">{row.original.reference}</span> },
      { accessorKey: "received_at", header: t("inventory.transfers.received", "Received"), meta: { label: t("inventory.transfers.received", "Received"), numeric: true, align: "start" }, cell: ({ row }) => fmtDateTime(row.original.received_at) },
      { id: "route", header: t("inventory.transfers.direction", "Direction"), meta: { label: t("inventory.transfers.direction", "Direction") }, cell: ({ row }) => <RouteCell from={row.original.source_branch_name} to={row.original.destination_branch_name} /> },
      { accessorKey: "ingredient_name", header: t("inventory.transfers.ingredient", "Ingredient"), meta: { label: t("inventory.transfers.ingredient", "Ingredient") } },
      { accessorKey: "difference", header: t("inventory.transfers.difference", "Difference"), meta: { label: t("inventory.transfers.difference", "Difference"), numeric: true }, cell: ({ row }) => `${row.original.difference > 0 ? "+" : ""}${fmtNumber(row.original.difference)} ${fmtUnit(row.original.unit)}` },
      { accessorKey: "value_difference", header: t("inventory.transfers.value", "Value"), meta: { label: t("inventory.transfers.value", "Value"), numeric: true }, cell: ({ row }) => fmtMoney(row.original.value_difference, { signed: true }) },
      { accessorKey: "note", header: t("inventory.transfers.note", "Note"), meta: { label: t("inventory.transfers.note", "Note") }, cell: ({ row }) => row.original.note ?? "—" },
    ],
    [t],
  );

  return review ? (
    <>
      <DataTable
        columns={reviewColumns}
        data={reviews.data ?? []}
        loading={reviews.isLoading}
        error={reviews.error}
        onRetry={() => void reviews.refetch()}
        getRowId={(r) => r.id}
        emptyState={<EmptyState icon={ArrowLeftRight} title={t("inventory.transfers.noOpenDifferences", "No differences to settle")} description={t("inventory.transfers.noOpenDifferencesHint", "When a transfer closes with a difference, it shows up here for the sender to settle.")} />}
      />
      <TransferSettleDialog difference={settling} onClose={() => setSettling(null)} />
    </>
  ) : (
    <DataTable
      columns={oldColumns}
      data={old.data ?? []}
      loading={old.isLoading}
      error={old.error}
      onRetry={() => void old.refetch()}
      getRowId={(r) => `${r.transfer_id}:${r.org_ingredient_id}`}
      emptyState={<EmptyState icon={ArrowLeftRight} title={t("inventory.transfers.noDifferences", "Everything arrived as sent")} description={t("inventory.transfers.noDifferencesHint", "Received transfers whose quantities differ from what was sent show up here.")} />}
    />
  );
}
