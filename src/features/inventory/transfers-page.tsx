import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeftRight, PackageSearch, PlusCircle } from "lucide-react";

import { Page, PageHeader } from "@/components/app/page";
import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { SegmentedControl } from "@/components/app/segmented-control";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/data/api/errors";
import type { StockTransfer, TransferDifference, TransferLineInput } from "@/data/api/generated/models";
import { getListTransfersQueryKey, getTransfer, listTransfers, useListBranches, useListTransfers, useListTransferDifferenceReviews, useTransferLocations } from "@/data/api/generated/api";
import { keepWhilePaging } from "@/data/api/keep-while-paging";
import { useRowWindow } from "@/hooks/use-paging";
import { useAuthz, useAuthzAt } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { useScope } from "@/data/scope/use-scope";
import { useListFilters, tableStateFrom } from "@/data/scope/use-list-filters";
import { transfersSearch } from "./search";
import { TRANSFERS_WINDOW, TRANSFERS_WINDOW_MAX, transfersListParams } from "./queries";
import { fmtUnit } from "@/lib/format";
import { exportFile, type ExcelColumn, toastExportError } from "@/lib/excel";
import { EXPORT_REQUEST, fetchAllPages } from "@/lib/export-all";
import { TransferDialog } from "./transfer-dialog";
import { TransferDrawer } from "./transfer-drawer";
import { transferPillLabel, groupRequests, isStockLocation } from "./transfers-lib";
import { useTransferSettings } from "./transfers-settings";
import { listColumns } from "./transfers-columns";
import { TransfersRequestsTab, TransfersPreparingTab } from "./transfers-requests-tab";
import { TransfersInTransitTab } from "./transfers-in-transit-tab";
import { TransfersDifferencesTab } from "./transfers-differences-tab";
import { TransfersChargesTab } from "./transfers-charges-tab";
import { ReplenishDialog } from "./replenish-dialog";

type Direction = "all" | "incoming" | "outgoing";
type Tab = "all" | "requested" | "draft" | "dispatched" | "received" | "cancelled" | "differences" | "charges";

export function TransfersPage() {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const { can } = useAuthz();
  const { branchId, scopeBranchId } = useScope();
  const settings = useTransferSettings();
  // Status tab, direction, sort and page live in the URL (./search.ts).
  const filters = useListFilters(transfersSearch);
  const dir: Direction = filters.values.dir;
  const setDir = (v: Direction) => filters.set({ dir: v });
  const tab: Tab = filters.values.tab;
  const setTab = (v: Tab) => filters.set({ tab: v });
  const [newOpen, setNewOpen] = useState(false);
  const [prefill, setPrefill] = useState<{ dest: string; lines: TransferLineInput[] } | null>(null);
  const [replenishOpen, setReplenishOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const logoUrl = useExportLogo();

  // The server lists the locations this person works at (owners: all), which
  // is exactly the set of sides they can act for.
  const branches = useListBranches({ org_id: orgId ?? "" }, { query: { enabled: !!orgId } });
  const active = useMemo(() => (branches.data ?? []).filter((b) => b.is_active), [branches.data]);
  const myBranchIds = useMemo(() => new Set(active.map((b) => b.id)), [active]);
  const here = active.find((b) => b.id === branchId) ?? null;
  // A person at one location still sends to, and asks from, the rest of the org.
  const canCreate = can(Cap.inventoryTransfersCreate);
  // Factories only on request: an older dashboard would read one as a selling branch (main decision C).
  const locations = useTransferLocations(orgId ?? "", { include_factories: true }, { query: { enabled: !!orgId && canCreate } });
  const selling = useMemo(() => (locations.data ?? []).filter((b) => b.kind === "branch"), [locations.data]);
  const canCreateHere = useAuthzAt(here?.id).can(Cap.inventoryTransfersCreate);

  // Same params as the sidebar prefetch (./queries.ts): a window of rows from
  // the newest, paged and sorted here (the endpoint's default silently stopped
  // at 100); paging past it widens it.
  const more = useRowWindow({
    resetKey: `${scopeBranchId}|${filters.values.tab}|${filters.values.dir}`,
    step: TRANSFERS_WINDOW,
    max: TRANSFERS_WINDOW_MAX,
  });
  const transfersParams = transfersListParams(filters.values, more.limit);
  const listTab = tab !== "differences" && tab !== "charges";
  const transfers = useListTransfers(scopeBranchId, transfersParams, {
    query: {
      enabled: !!scopeBranchId && listTab,
      placeholderData: keepWhilePaging(getListTransfersQueryKey(scopeBranchId, transfersParams), "limit"),
    },
  });
  // Badges: rows waiting for you, and open differences (review on).
  const waitingQuery = useListTransfers(scopeBranchId, { status: "requested", limit: TRANSFERS_WINDOW, offset: 0 }, { query: { enabled: !!scopeBranchId } });
  const waiting = groupRequests(waitingQuery.data ?? [], myBranchIds).waiting.length;
  const review = !!settings.transfer_difference_review;
  const openDiffs = useListTransferDifferenceReviews(orgId ?? "", { state: "open" }, { query: { enabled: !!orgId && review } });
  const canApprove = can(Cap.inventoryTransfersApprove);
  const canResolve = (d: TransferDifference) => canApprove && myBranchIds.has(d.source_branch_id);
  const opened = (transfers.data ?? []).find((x) => x.id === openId) ?? null;
  const [openedSnapshot, setOpenedSnapshot] = useState<StockTransfer | null>(null);
  const drawerTransfer = opened ?? (openedSnapshot?.id === openId ? openedSnapshot : null);

  const columns = useMemo(() => listColumns(t), [t]);

  // A row of the in-transit report may sit outside the loaded window: fetch it by id.
  const openById = async (id: string) => {
    const known = (transfers.data ?? []).find((x) => x.id === id);
    try {
      openTransfer(known ?? (await getTransfer(id)));
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };
  const openTransfer = (tr: StockTransfer) => { setOpenedSnapshot(tr); setOpenId(tr.id); };

  const handleExport = async () => {
    setExporting(true);
    try {
      // The list's own filters (direction, status tab), every row of them: never the window on screen.
      const { direction, status } = transfersListParams(filters.values);
      const rows = await fetchAllPages<StockTransfer>(
        async (offset, limit) => ({
          rows: await listTransfers(scopeBranchId, { direction, status, limit, offset }, EXPORT_REQUEST),
        }),
        (tr) => tr.id,
      );
      // One row per line: a spreadsheet wants quantities it can sum.
      const flat = rows.flatMap((tr) => tr.lines.map((l) => ({ tr, l })));
      type Row = (typeof flat)[number];
      const cols: ExcelColumn<Row>[] = [
        { header: t("inventory.transfers.reference", "Ref"), accessor: (r) => r.tr.reference, type: "text", width: 10 },
        { header: t("common.date", "Date"), accessor: (r) => r.tr.created.at, type: "dateTime", width: 20 },
        { header: t("common.status", "Status"), accessor: (r) => transferPillLabel(t, r.tr), type: "text", width: 12 },
        { header: t("inventory.transfers.from", "From"), accessor: (r) => r.tr.source_branch_name, type: "text", width: 22 },
        { header: t("inventory.transfers.to", "To"), accessor: (r) => r.tr.destination_branch_name, type: "text", width: 22 },
        { header: t("inventory.transfers.ingredient", "Ingredient"), accessor: (r) => r.l.ingredient_name, type: "text", width: 26 },
        { header: t("inventory.transfers.sent", "Sent"), accessor: (r) => r.l.qty_sent, type: "number", width: 10 },
        { header: t("inventory.transfers.received", "Received"), accessor: (r) => r.l.qty_received ?? "", type: "number", width: 10 },
        { header: t("inventory.catalog.unit", "Unit"), accessor: (r) => fmtUnit(r.l.unit), type: "text", width: 8 },
        { header: t("inventory.transfers.note", "Note"), accessor: (r) => r.tr.note ?? "", type: "text", width: 30 },
      ];
      await exportFile({ filename: "Madar-Transfers", logoUrl, sheets: [{ name: t("inventory.transfers.title", "Transfers"), title: t("inventory.transfers.title", "Transfers"), rows: flat as unknown as Record<string, unknown>[], columns: cols as unknown as ExcelColumn<Record<string, unknown>>[] }] });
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
        title={t("inventory.transfers.title", "Transfers")}
        actions={
          <>
            <ExportButton onExport={handleExport} loading={exporting} disabled={!listTab || !(transfers.data?.length)} />
            {isStockLocation(here?.kind) && canCreateHere && selling.length ? (
              <Button variant="outline" onClick={() => setReplenishOpen(true)}>
                <PackageSearch className="size-4" />
                {t("inventory.transfers.replenish", "Replenish a branch")}
              </Button>
            ) : null}
            {canCreate ? (
              <Button onClick={() => { setPrefill(null); setNewOpen(true); }}>
                <PlusCircle className="size-4" />
                {t("inventory.transfers.create", "New transfer")}
              </Button>
            ) : null}
          </>
        }
        below={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl<Tab>
              value={tab}
              onChange={setTab}
              prefetch="tab"
              aria-label={t("common.status", "Status")}
              options={[
                { value: "requested", label: <TabLabel text={t("inventory.transfers.tabRequests", "Requests")} count={waiting} /> },
                { value: "draft", label: t("inventory.transfers.tabPreparing", "Being prepared") },
                { value: "dispatched", label: t("inventory.transfers.tabInTransit", "In transit") },
                { value: "differences", label: <TabLabel text={t("inventory.transfers.differences", "Differences")} count={review ? (openDiffs.data?.length ?? 0) : 0} /> },
                { value: "received", label: t("inventory.transfers.tabReceived", "Received") },
                { value: "all", label: t("inventory.transfers.tabAll", "All") },
                ...(settings.transfer_pricing === "cost_plus" ? [{ value: "charges" as const, label: t("inventory.transfers.internalCharges", "Internal charges") }] : []),
              ]}
            />
            {listTab && tab !== "dispatched" ? (
              <SegmentedControl<Direction>
                value={dir}
                onChange={setDir}
                prefetch="dir"
                aria-label={t("inventory.transfers.direction", "Direction")}
                options={[
                  { value: "all", label: t("inventory.transfers.bothWays", "Both ways") },
                  { value: "incoming", label: t("inventory.transfers.incoming", "Incoming") },
                  { value: "outgoing", label: t("inventory.transfers.outgoing", "Outgoing") },
                ]}
              />
            ) : null}
          </div>
        }
      />

      {tab === "differences" ? (
        <TransfersDifferencesTab review={review} canResolve={canResolve} />
      ) : tab === "charges" ? (
        <TransfersChargesTab />
      ) : tab === "dispatched" ? (
        <TransfersInTransitTab onOpenTransfer={(id) => void openById(id)} />
      ) : tab === "requested" ? (
        <TransfersRequestsTab rows={transfers.data ?? []} loading={transfers.isLoading} error={transfers.error} onRetry={() => void transfers.refetch()} onOpen={openTransfer} myBranchIds={myBranchIds} />
      ) : tab === "draft" ? (
        <TransfersPreparingTab rows={transfers.data ?? []} loading={transfers.isLoading} error={transfers.error} onRetry={() => void transfers.refetch()} onOpen={openTransfer} />
      ) : (
        <DataTable
          columns={columns}
          data={transfers.data ?? []}
          loading={transfers.isLoading}
          error={transfers.error}
          onRetry={() => void transfers.refetch()}
          getRowId={(tr) => tr.id}
          onRowClick={openTransfer}
          // Sort and page stay in the URL; the table pages the window it holds.
          urlState={tableStateFrom(filters)}
          more={more.more(transfers.data?.length ?? 0, transfers.isFetching)}
          emptyState={<EmptyState icon={ArrowLeftRight} title={t("inventory.transfers.noTransfers", "No transfers found")} />}
        />
      )}

      <TransferDrawer
        transfer={drawerTransfer}
        onOpenChange={(o) => !o && setOpenId(null)}
        onChanged={(tr) => { setOpenedSnapshot(tr); setOpenId(tr.id); }}
        branches={active}
        myBranchIds={myBranchIds}
      />

      <TransferDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        branches={active}
        myBranchIds={myBranchIds}
        defaultSourceId={here?.id ?? null}
        defaultDestinationId={prefill?.dest ?? null}
        prefillLines={prefill?.lines}
        onDone={(tr) => { setOpenedSnapshot(tr); setOpenId(tr.id); }}
      />

      {here && isStockLocation(here.kind) ? (
        <ReplenishDialog
          open={replenishOpen}
          onOpenChange={setReplenishOpen}
          warehouse={here}
          branches={selling}
          onPick={(dest, lines) => { setReplenishOpen(false); setPrefill({ dest, lines }); setNewOpen(true); }}
        />
      ) : null}
    </Page>
  );
}

/** A tab's words with a small count badge (nothing at zero). */
function TabLabel({ text, count }: { text: string; count: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {text}
      {count > 0 ? <span className="tabular rounded-full bg-destructive/15 px-1.5 text-xs leading-5">{count}</span> : null}
    </span>
  );
}
