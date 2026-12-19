/**
 * Journal: every entry of the books, newest first, with the filters the
 * accountant reaches for (dates, source, kind, status, search; the branch is
 * the header's scope). A row opens the entry in a drawer. "New entry" is the
 * manual entry dialog; everything else here is read-only.
 */
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { BookOpen, PlusCircle } from "lucide-react";

import { ClearFiltersButton } from "@/components/app/clear-filters-button";
import { DataTable } from "@/components/app/data-table";
import { DatePicker } from "@/components/app/date-picker";
import { EmptyState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Page, PageHeader } from "@/components/app/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusPill } from "@/components/app/status-pill";
import { exportJournal, useListJournalEntries } from "@/data/api/generated/api";
import type { JournalEntry, SourceType } from "@/data/api/generated/models";
import { useAuthz } from "@/data/authz/use-authz";
import { pagingFrom, useListFilters, useSearchInput } from "@/data/scope/use-list-filters";
import { useScope } from "@/data/scope/use-scope";
import { Cap } from "@/generated/capabilities";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { usePaging } from "@/hooks/use-paging";
import { exportFile, toastExportError } from "@/lib/excel";
import { fmtDate, fmtMoney } from "@/lib/format";
import { journalConfig } from "../exports";
import { defaultRange, movedPastLock } from "../lib";
import { EntryKindPill, EntryStatusPill, NotSetUp, PostedThrough, sourceText, useAccountingSettings } from "../parts";
import { journalSearch } from "../search";
import { ManualEntryDialog } from "../entry/manual-entry-dialog";
import { EntryDrawer } from "./entry-drawer";

export const SOURCE_TYPES: SourceType[] = [
  "pos_day", "stock_day", "purchase", "purchase_return", "stocktake", "transfer", "production_order",
  "supplier_doc", "supplier_payment", "till_cash_day", "till_close", "stock_valuation", "manual",
];

export function JournalPage() {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const { branchId } = useScope();
  const authz = useAuthz();
  const filters = useListFilters(journalSearch);
  const f = filters.values;
  const logoUrl = useExportLogo();
  const settings = useAccountingSettings();
  const canCreate = authz.can(Cap.accountingEntriesCreate);

  const range = { ...defaultRange(), ...(f.from ? { from: f.from } : {}), ...(f.to ? { to: f.to } : {}) };
  const [search, setSearch] = useSearchInput(f.q, (v) => filters.set({ q: v }), 300);
  const paging = usePaging({ url: pagingFrom(filters), resetKey: `${f.q}|${f.source}|${f.kind}|${f.status}|${range.from}|${range.to}|${branchId ?? ""}` });

  const [openId, setOpenId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ entry?: JournalEntry } | null>(null);

  const params = {
    from: range.from,
    to: range.to,
    ...(f.source ? { source_type: f.source } : {}),
    ...(f.kind !== "all" ? { kind: f.kind } : {}),
    ...(f.status !== "all" ? { status: f.status } : {}),
    ...(branchId ? { branch_id: branchId } : {}),
    ...(f.q.trim() ? { q: f.q.trim() } : {}),
    limit: paging.size,
    offset: (paging.page - 1) * paging.size,
  };
  const q = useListJournalEntries(orgId, params as never, { query: { enabled: !!orgId && settings.data?.set_up === true, placeholderData: (prev) => prev } });

  const columns = useMemo<ColumnDef<JournalEntry>[]>(() => [
    {
      accessorKey: "ref",
      header: t("accounting.journal.col.ref", "Entry"),
      meta: { label: t("accounting.journal.col.ref", "Entry"), phone: "title" },
      cell: ({ row }) => <bdi className="font-medium">{row.original.ref ?? t("accounting.journal.draftRef", "Draft")}</bdi>,
    },
    {
      accessorKey: "date",
      header: t("accounting.common.date", "Date"),
      meta: { label: t("accounting.common.date", "Date") },
      cell: ({ row }) => (
        <div>
          {fmtDate(row.original.date)}
          {movedPastLock(row.original) ? (
            <div><StatusPill tone="warning" size="sm">{t("accounting.journal.movedPastLock", "Moved past the lock date")}</StatusPill></div>
          ) : null}
        </div>
      ),
    },
    {
      id: "source",
      header: t("accounting.common.source", "Source"),
      meta: { label: t("accounting.common.source", "Source") },
      cell: ({ row }) => sourceText(row.original, t as never) || "—",
    },
    {
      accessorKey: "memo",
      header: t("accounting.common.memo", "Memo"),
      meta: { label: t("accounting.common.memo", "Memo") },
      cell: ({ row }) => row.original.memo ?? "",
    },
    {
      accessorKey: "total",
      header: t("accounting.common.total", "Total"),
      meta: { label: t("accounting.common.total", "Total"), numeric: true },
      cell: ({ row }) => fmtMoney(row.original.total),
    },
    {
      id: "kind",
      header: t("accounting.journal.col.kind", "Kind"),
      meta: { label: t("accounting.journal.col.kind", "Kind") },
      cell: ({ row }) => <EntryKindPill kind={row.original.kind} />,
    },
    {
      accessorKey: "status",
      header: t("accounting.journal.col.status", "Status"),
      meta: { label: t("accounting.journal.col.status", "Status") },
      cell: ({ row }) => <EntryStatusPill status={row.original.status} />,
    },
  ], [t]);

  const onExport = async (pick: { sheet?: number }) => {
    if (!orgId) return;
    try {
      const rows = await exportJournal(orgId, { from: range.from, to: range.to, ...(branchId ? { branch_id: branchId } : {}) } as never);
      await exportFile(journalConfig(rows, range, t as never, logoUrl), pick);
    } catch (e) {
      toastExportError(e);
      throw e;
    }
  };

  const notSetUp = settings.data && !settings.data.set_up;

  return (
    <Page>
      <PageHeader
        title={t("accounting.journal.title", "Journal")}
        subtitle={<PostedThrough date={settings.data?.posted_through} />}
        actions={
          <>
            {!notSetUp ? <ExportButton onExport={onExport} rowCount={q.data?.total} label={t("accounting.common.exportCsv", "Export")} /> : null}
            {canCreate && !notSetUp ? (
              <Button onClick={() => setDialog({})}><PlusCircle className="size-4" />{t("accounting.journal.newEntry", "New entry")}</Button>
            ) : null}
          </>
        }
      />
      {notSetUp ? (
        <NotSetUp />
      ) : (
        <DataTable
          columns={columns}
          data={q.data?.items ?? []}
          loading={q.isLoading || settings.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
          getRowId={(e) => e.id}
          onRowClick={(e) => setOpenId(e.id)}
          selectedRowId={openId}
          hideViewOptions
          serverPaging={{ ...paging, total: q.data?.total }}
          toolbar={
            <>
              <Input
                type="search"
                className="h-9 w-56"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("accounting.journal.search", "Search ref, memo or source")}
                aria-label={t("accounting.journal.search", "Search ref, memo or source")}
              />
              <DatePicker dateOnly value={range.from} onChange={(v) => filters.set({ from: v })} aria-label={t("accounting.common.from", "From")} />
              <DatePicker dateOnly value={range.to} onChange={(v) => filters.set({ to: v })} aria-label={t("accounting.common.to", "To")} />
              <Select value={f.source || "all"} onValueChange={(v) => filters.set({ source: v === "all" ? "" : v })}>
                <SelectTrigger className="h-9 w-44" aria-label={t("accounting.common.source", "Source")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("accounting.journal.allSources", "All sources")}</SelectItem>
                  {SOURCE_TYPES.map((s) => <SelectItem key={s} value={s}>{t(`accounting.sourceTypes.${s}`, s)}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={f.kind} onValueChange={(v) => filters.set({ kind: v as typeof f.kind })}>
                <SelectTrigger className="h-9 w-40" aria-label={t("accounting.journal.col.kind", "Kind")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("accounting.journal.allKinds", "All kinds")}</SelectItem>
                  {(["original", "adjustment", "reversal", "manual", "opening"] as const).map((k) => <SelectItem key={k} value={k}>{t(`accounting.entryKinds.${k}`, k)}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={f.status} onValueChange={(v) => filters.set({ status: v as typeof f.status })}>
                <SelectTrigger className="h-9 w-40" aria-label={t("accounting.journal.col.status", "Status")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("accounting.journal.allStatuses", "All statuses")}</SelectItem>
                  {(["draft", "posted", "reversed"] as const).map((s) => <SelectItem key={s} value={s}>{t(`accounting.entryStatuses.${s}`, s)}</SelectItem>)}
                </SelectContent>
              </Select>
              <ClearFiltersButton filters={filters} />
            </>
          }
          emptyState={<EmptyState icon={BookOpen} title={t("accounting.journal.empty", "No entries in this range yet. Documents are posted every few minutes.")} />}
        />
      )}

      <EntryDrawer
        entryId={openId}
        onOpenChange={(o) => !o && setOpenId(null)}
        onOpenEntry={setOpenId}
        onEdit={(entry) => { setOpenId(null); setDialog({ entry }); }}
      />
      <ManualEntryDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        entry={dialog?.entry}
      />
    </Page>
  );
}
