import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";

import { ChartCard } from "@/components/app/chart-card";
import { ClearFiltersButton } from "@/components/app/clear-filters-button";
import { DataTable, type DataTableColumnMeta } from "@/components/app/data-table";
import { SearchInput } from "@/components/app/search-input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { PayoutRow } from "@/data/api/generated/models";
import type { ListFilters } from "@/data/scope/use-list-filters";
import { tableStateFrom, useDropUnknown, useSearchInput } from "@/data/scope/use-list-filters";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PAYOUT_TYPE_KEYS, payoutTypeLabel } from "@/features/tills/payout-types";
import { ChartEmpty } from "../operations/report-kit";
import type { payoutsReportSearch } from "../search";
import { itemOptions, payoutItemText, tellerOptions } from "./lib";

type Filters = ListFilters<(typeof payoutsReportSearch)["spec"]>;

/** "All" in a filter select (Radix refuses an empty value). */
const ALL = "all";

/**
 * Every pay-out in the period, newest first, filtered by type, by who recorded
 * it, by the item a stock purchase names, and by words in the note. A pay-out
 * a correction reversed stays listed, struck through and marked, and is out of
 * every total above.
 */
export function PayoutsList({
  rows,
  shown,
  loading,
  error,
  onRetry,
  filters,
  showBranch,
}: {
  /** Every pay-out of the period (the filters' choices come from these). */
  rows: PayoutRow[];
  /** The ones the filters keep. */
  shown: PayoutRow[];
  loading: boolean;
  /** A failed load, or the words of a refused range (no Retry then). */
  error: unknown;
  onRetry?: () => void;
  filters: Filters;
  /** All branches in scope: a Branch column (one branch: every row says the same). */
  showBranch: boolean;
}) {
  const { t } = useTranslation();
  const f = filters.values;
  const [q, setQ] = useSearchInput(f.q, (v) => filters.set({ q: v }));
  const tellers = useMemo(() => tellerOptions(rows), [rows]);
  const items = useMemo(() => itemOptions(rows, t("tills.payoutItemNone", "Not named")), [rows, t]);
  // A teller or item no longer in the period's list (another period, a link) is dropped, not shown as a blank.
  const loaded = !loading && !error;
  useDropUnknown(f.teller, loaded ? tellers.map((o) => o.value) : undefined, () => filters.set({ teller: "" }));
  useDropUnknown(f.item, loaded ? items.map((o) => o.value) : undefined, () => filters.set({ item: "" }));

  const columns = useMemo<ColumnDef<PayoutRow>[]>(() => {
    const L = {
      when: t("reports.payouts.col.when", "When"),
      branch: t("reports.payouts.col.branch", "Branch"),
      teller: t("reports.payouts.col.recordedBy", "Recorded by"),
      type: t("reports.payouts.col.type", "Type"),
      item: t("reports.payouts.col.item", "Item"),
      note: t("reports.payouts.col.note", "Note"),
      amount: t("reports.payouts.col.amount", "Amount"),
    };
    return [
      {
        accessorKey: "created_at",
        header: L.when,
        meta: { label: L.when } satisfies DataTableColumnMeta,
        cell: ({ row }) => <span className="whitespace-nowrap">{fmtDateTime(row.original.created_at)}</span>,
      },
      ...(showBranch
        ? [{ accessorKey: "branch_name", header: L.branch, meta: { label: L.branch } satisfies DataTableColumnMeta } satisfies ColumnDef<PayoutRow>]
        : []),
      { accessorKey: "teller_name", header: L.teller, meta: { label: L.teller } satisfies DataTableColumnMeta },
      {
        id: "type",
        accessorFn: (r) => payoutTypeLabel(t, r.payout_type),
        header: L.type,
        meta: { label: L.type } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span className={cn(!row.original.payout_type && "text-muted-foreground")}>{payoutTypeLabel(t, row.original.payout_type)}</span>
            {row.original.expense_advance ? <Badge variant="outline">{t("reports.payouts.expenseAdvance", "Expense advance")}</Badge> : null}
          </span>
        ),
      },
      {
        id: "item",
        accessorFn: (r) => payoutItemText(t, r) ?? "",
        header: L.item,
        meta: { label: L.item } satisfies DataTableColumnMeta,
        // A stock purchase that named none says so; the other types have no item to name.
        cell: ({ row }) => {
          const item = payoutItemText(t, row.original);
          return item === null ? "—" : <span className={cn(!row.original.payout_item_name && "text-muted-foreground")}>{item}</span>;
        },
      },
      {
        accessorKey: "note",
        header: L.note,
        meta: { label: L.note, className: "min-w-40" } satisfies DataTableColumnMeta,
        cell: ({ row }) => row.original.note || "—",
      },
      {
        accessorKey: "amount",
        header: L.amount,
        meta: { label: L.amount, numeric: true } satisfies DataTableColumnMeta,
        cell: ({ row }) =>
          row.original.corrected ? (
            // Struck through and named: the strike alone says nothing to a screen reader.
            <span className="inline-flex items-center justify-end gap-1.5" data-testid="payout-corrected">
              <Badge variant="outline">{t("reports.payouts.corrected", "Corrected")}</Badge>
              <span className="text-muted-foreground line-through">{fmtMoney(row.original.amount)}</span>
            </span>
          ) : (
            fmtMoney(row.original.amount)
          ),
      },
    ];
  }, [t, showBranch]);

  const toolbar = (
    <>
      <SearchInput value={q} onChange={setQ} placeholder={t("reports.payouts.searchNote", "Search notes")} className="sm:w-60" inputClassName="h-9" />
      <Select value={f.type || ALL} onValueChange={(v) => filters.set({ type: (v === ALL ? "" : v) as typeof f.type })}>
        <SelectTrigger className="h-9 w-44" aria-label={t("reports.payouts.col.type", "Type")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("reports.payouts.allTypes", "All types")}</SelectItem>
          {PAYOUT_TYPE_KEYS.map((k) => (
            <SelectItem key={k} value={k}>
              {payoutTypeLabel(t, k)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={f.teller || ALL} onValueChange={(v) => filters.set({ teller: v === ALL ? "" : v })}>
        <SelectTrigger className="h-9 w-44" aria-label={t("reports.payouts.col.recordedBy", "Recorded by")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("reports.payouts.allTellers", "Everyone")}</SelectItem>
          {tellers.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {items.length > 0 ? (
        <Select value={f.item || ALL} onValueChange={(v) => filters.set({ item: v === ALL ? "" : v })}>
          <SelectTrigger className="h-9 w-44" aria-label={t("reports.payouts.col.item", "Item")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("reports.payouts.allItems", "All items")}</SelectItem>
            {items.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <ClearFiltersButton filters={filters} keep={["gran"]} />
    </>
  );

  // Sort and page in the URL; the note search is the page's own (above), so the export takes what is shown.
  const urlState = { ...tableStateFrom(filters), search: undefined, onSearchChange: undefined };

  return (
    <ChartCard
      title={t("reports.payouts.list", "Every pay-out")}
      description={t("reports.payouts.listHint", "Newest first. Struck-through pay-outs were reversed by a correction and are left out of every total.")}
      contentClassName="px-3 sm:px-0"
    >
      <DataTable
        framed={false}
        hideViewOptions
        toolbarClassName="sm:px-5"
        columns={columns}
        data={shown}
        loading={loading}
        error={error}
        onRetry={onRetry}
        getRowId={(r) => r.id}
        toolbar={toolbar}
        urlState={urlState}
        emptyState={
          <ChartEmpty
            title={
              rows.length > 0
                ? t("reports.payouts.noMatch", "No pay-outs match these filters")
                : t("reports.payouts.empty", "No pay-outs from tills opened in this period")
            }
          />
        }
      />
    </ChartCard>
  );
}
