/**
 * Reports › Pay-outs (owner, 2026-12-12): what the drawers' cash was paid out
 * FOR. Totals per type with the previous period beside them, the trend, the
 * split by branch and by who recorded it, stock purchases by item, where the
 * cash taken at the counter went, and every pay-out in a filterable list.
 *
 * The type is a label: it changes no figure anywhere else (drawer, P&L, cost
 * of goods, stock). A pay-out recorded without one is "Unspecified", shown as
 * its own type. The figures follow the Tills report's rules (tills opened in
 * the period, a correction netted into what it corrects), so the pay-outs
 * here add up to that report's Pay-outs column; the access is the same,
 * `till.read.branch`.
 */
import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  CircleHelp,
  HandCoins,
  Landmark,
  Package,
  Receipt,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

import { ErrorState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { LedgerStrip, type LedgerItem } from "@/components/app/ledger-strip";
import { Page, PageHeader } from "@/components/app/page";
import { Restricted } from "@/components/app/restricted";
import { useBranchPayoutRows, useBranchPayouts } from "@/data/api/generated/api";
import type { BranchPayoutsParams, PayoutRow, PayoutsReport } from "@/data/api/generated/models";
import { useAuthz } from "@/data/authz/use-authz";
import { useScope } from "@/data/scope/use-scope";
import { useListFilters } from "@/data/scope/use-list-filters";
import { Cap } from "@/generated/capabilities";
import { useExportLogo } from "@/hooks/use-export-logo";
import type { ExportPick } from "@/lib/export-format";
import { exportFile, type ExcelColumn, toastExportError } from "@/lib/excel";
import { fmtDate, fmtMoney, fmtPercent } from "@/lib/format";
import { isKnownPayoutKey, payoutTypeLabel, type PayoutTypeKey } from "@/features/tills/payout-types";
import { isRangeRefused } from "../tills/lib";
import { ChartGrid, ReportStack } from "../operations/report-kit";
import { payoutsReportSearch } from "../search";
import {
  changeOf,
  changeRatio,
  figuresByType,
  filterRows,
  granularityOf,
  payoutItemText,
  splitRows,
  tileKeys,
  typesPresent,
  type Change,
  type Granularity,
  type RowFilter,
} from "./lib";
import { PayoutsList } from "./payouts-list";
import { fetchEveryPayout, payoutRowsParams, payoutsParams } from "./queries";
import { CashFlowCard, SplitCard, StockItemsCard, TrendCard } from "./sections";

/** Stable identity for "no rows yet", so the memos below do not churn per render. */
const NO_ROWS: PayoutRow[] = [];

const ICONS: Record<PayoutTypeKey, LucideIcon> = {
  expense: Receipt,
  stock_purchase: Package,
  owner_withdrawal: UserRound,
  staff_payment: Users,
  bank_deposit: Landmark,
  unspecified: CircleHelp,
};

/**
 * A tile's foot: how many pay-outs, and how the total compares with the
 * previous period. In plain words, not green and red: more money paid out is
 * not good or bad by itself (a bank deposit is not a loss).
 */
function TileHint({ pays, change, previous }: { pays: number; change: Change; previous: number }) {
  const { t } = useTranslation();
  let line: ReactNode = null;
  if (change.kind === "new") line = t("reports.payouts.changeNew", "None in the previous period");
  else if (change.kind === "same") line = t("reports.payouts.changeSame", "Same as the previous period");
  else if (change.kind === "up" || change.kind === "down") {
    const Arrow = change.kind === "up" ? ArrowUpRight : ArrowDownRight;
    line = (
      <span className="inline-flex items-center gap-0.5">
        <Arrow aria-hidden className="size-3 shrink-0" />
        {change.kind === "up"
          ? t("reports.payouts.changeUp", { pct: fmtPercent(change.ratio), defaultValue: "{{pct}} more than the previous period" })
          : t("reports.payouts.changeDown", { pct: fmtPercent(change.ratio), defaultValue: "{{pct}} less than the previous period" })}
      </span>
    );
  }
  return (
    <span className="flex flex-col gap-0.5 text-muted-foreground">
      <span>{t("reports.payouts.countShort", { count: pays, defaultValue: "{{count}} pay-outs" })}</span>
      {line ? (
        <span data-testid="payout-change" title={t("reports.payouts.previousWas", { amount: fmtMoney(previous), defaultValue: "Previous period: {{amount}}" })}>
          {line}
        </span>
      ) : null}
    </span>
  );
}

export function PayoutsPage() {
  const { t } = useTranslation();
  const { branchId, scopeBranchId, from, to } = useScope();
  const authz = useAuthz();
  // The Tills report's access: plain till.read gets the caller's own tills
  // only, which under this title would pass for the branch's.
  const canSee = authz.can(Cap.tillReadBranch);
  const filters = useListFilters(payoutsReportSearch);
  // The link's day/week/month, else the range's own (a year opens by month).
  const granularity: Granularity = granularityOf(filters.values.gran, from, to);
  const [exporting, setExporting] = useState(false);
  const logoUrl = useExportLogo();

  const params = payoutsParams({ from, to }, granularity);
  const report = useBranchPayouts(scopeBranchId, params, {
    query: {
      enabled: canSee,
      // Another day/week/month over the same branch and period keeps the
      // figures on screen while the trend reloads; anything else starts clean.
      placeholderData: (prev: PayoutsReport | undefined, prevQuery?: { queryKey: readonly unknown[] }) => {
        const [path, p] = (prevQuery?.queryKey ?? []) as [unknown, BranchPayoutsParams | undefined];
        return path === `/reports/branches/${scopeBranchId}/payouts` && p?.from === from && p?.to === to ? prev : undefined;
      },
    },
  });
  const list = useBranchPayoutRows(scopeBranchId, payoutRowsParams({ from, to }), { query: { enabled: canSee } });

  const data = report.data;
  const rows = list.data ?? NO_ROWS;
  const f = filters.values;
  const rowFilter: RowFilter = useMemo(() => ({ type: f.type, teller: f.teller, item: f.item, q: f.q }), [f.type, f.teller, f.item, f.q]);
  const shown = useMemo(() => filterRows(rows, rowFilter), [rows, rowFilter]);

  // A refused range (400: over 5000 pay-outs, or the period backwards) is the
  // person's to fix by shortening the period: say so, with no Retry.
  const listRefused = isRangeRefused(list.error);
  const listError: unknown = listRefused
    ? t("reports.payouts.rangeRefused", "Too many pay-outs to list for this period. Choose a shorter date range.")
    : list.error;

  const cur = useMemo(() => figuresByType(data?.totals ?? []), [data]);
  const prev = useMemo(() => figuresByType(data?.previous_totals ?? []), [data]);
  const types = useMemo(() => typesPresent(data?.totals ?? []), [data]);
  // The six, then any word a newer server sends: a tile each, a row each in the file.
  const keys = useMemo(() => tileKeys(data?.totals ?? [], data?.previous_totals ?? []), [data]);
  const byBranch = useMemo(() => splitRows(data?.by_branch ?? [], (r) => r.branch_id, (r) => r.branch_name), [data]);
  const byTeller = useMemo(() => splitRows(data?.by_teller ?? [], (r) => r.teller_id, (r) => r.teller_name || "—"), [data]);
  const totalAmount = data?.totals.reduce((s, r) => s + r.amount, 0) ?? 0;
  const totalCount = data?.totals.reduce((s, r) => s + r.count, 0) ?? 0;
  const previousAmount = data?.previous_totals.reduce((s, r) => s + r.amount, 0) ?? 0;

  const failed = report.isError;
  // Past 5,000 tills the report is refused (400), as the Tills report is: the
  // person's to fix by shortening the period, so said once, with no Retry.
  const reportRefused = isRangeRefused(report.error);
  // The server compares the same elapsed span (today so far against yesterday
  // up to the same time), so a running period's change is shown as well.
  const hasPrevious = !!data?.previous_from;
  const tileOf = (key: string, label: string, icon: LucideIcon, now: { amount: number; count: number }, before: number): LedgerItem =>
    // A failed load reads "—", never a zero.
    failed
      ? { key, label, icon, value: "—" }
      : {
          key,
          label,
          icon,
          value: now.amount,
          formatType: "money",
          loading: report.isLoading,
          hint: <TileHint pays={now.count} change={changeOf(now.amount, before, hasPrevious)} previous={before} />,
        };
  const kpis: LedgerItem[] = [
    tileOf("all", t("reports.payouts.allPayouts", "All pay-outs"), HandCoins, { amount: totalAmount, count: totalCount }, previousAmount),
    ...keys.map((key) =>
      tileOf(key, payoutTypeLabel(t, key), isKnownPayoutKey(key) ? ICONS[key] : CircleHelp, cur.get(key) ?? { amount: 0, count: 0 }, prev.get(key)?.amount ?? 0),
    ),
  ];
  const cardState = { loading: report.isLoading, error: report.isError, onRetry: () => void report.refetch() };

  const runExport = async (pick?: ExportPick) => {
    if (!data) return;
    setExporting(true);
    try {
      const title = t("nav.reportsPayouts", "Pay-outs");
      const period = t("reports.payouts.period", { from: fmtDate(from), to: fmtDate(to), defaultValue: "{{from}} to {{to}}" });

      // "By type": a row per tile's type, then the Total, from the report alone.
      type TypeLine = { label: string; amount: number; count: number; previous: number };
      const typeLines: TypeLine[] = [
        ...keys.map((key) => ({
          label: payoutTypeLabel(t, key),
          amount: cur.get(key)?.amount ?? 0,
          count: cur.get(key)?.count ?? 0,
          previous: prev.get(key)?.amount ?? 0,
        })),
        { label: t("reports.payouts.total", "Total"), amount: totalAmount, count: totalCount, previous: previousAmount },
      ];
      const typeCols: ExcelColumn<TypeLine>[] = [
        { header: t("reports.payouts.col.type", "Type"), accessor: (r) => r.label, type: "text", width: 22 },
        { header: t("reports.payouts.countCol", "Pay-outs"), accessor: (r) => r.count, type: "integer" },
        { header: t("reports.payouts.col.amount", "Amount"), accessor: (r) => r.amount, type: "money" },
        ...(hasPrevious
          ? ([
              { header: t("reports.payouts.previousPeriod", "Previous period"), accessor: (r) => r.previous, type: "money" },
              { header: t("reports.payouts.col.change", "Change"), accessor: (r) => changeRatio(r.amount, r.previous), type: "percent" },
            ] satisfies ExcelColumn<TypeLine>[])
          : []),
      ];

      // "Every pay-out": every row matching the list's filters, read a page at
      // a time, never the list on screen (refused past 5,000, or still
      // loading). Not read when only "By type" is asked for.
      const wantsRows = pick?.sheet === undefined || pick.sheet === 1;
      const every = wantsRows ? filterRows(await fetchEveryPayout(scopeBranchId, { from, to }, data.payout_rows), rowFilter) : [];
      const yesNo = (v: boolean) => (v ? t("common.yes", "Yes") : t("common.no", "No"));
      const listCols: ExcelColumn<PayoutRow>[] = [
        // The shop's calendar day as it came (YYYY-MM-DD): typed as a date it would be read as an instant and could move a day.
        { header: t("reports.payouts.col.businessDate", "Business day"), accessor: (r) => r.business_date, type: "text" },
        { header: t("reports.payouts.col.when", "When"), accessor: (r) => r.created_at, type: "dateTime" },
        { header: t("reports.payouts.col.branch", "Branch"), accessor: (r) => r.branch_name, type: "text" },
        { header: t("reports.payouts.col.recordedBy", "Recorded by"), accessor: (r) => r.teller_name, type: "text" },
        { header: t("reports.payouts.col.type", "Type"), accessor: (r) => payoutTypeLabel(t, r.payout_type), type: "text" },
        { header: t("reports.payouts.col.item", "Item"), accessor: (r) => payoutItemText(t, r) ?? "", type: "text" },
        { header: t("reports.payouts.col.note", "Note"), accessor: (r) => r.note, type: "text" },
        { header: t("reports.payouts.col.amount", "Amount"), accessor: (r) => r.amount, type: "money" },
        { header: t("reports.payouts.corrected", "Corrected"), accessor: (r) => yesNo(r.corrected), type: "text" },
        { header: t("reports.payouts.expenseAdvance", "Expense advance"), accessor: (r) => yesNo(r.expense_advance), type: "text" },
      ];

      await exportFile(
        {
          filename: `Madar-${title}`,
          logoUrl,
          sheets: [
            {
              name: t("reports.payouts.byType", "By type"),
              title,
              subtitle: period,
              rows: typeLines as unknown as Record<string, unknown>[],
              columns: typeCols as unknown as ExcelColumn<Record<string, unknown>>[],
            },
            {
              name: t("reports.payouts.list", "Every pay-out"),
              title,
              subtitle: period,
              rows: every as unknown as Record<string, unknown>[],
              columns: listCols as unknown as ExcelColumn<Record<string, unknown>>[],
            },
          ],
        },
        pick,
      );
    } catch (e) {
      // A page that failed: the error, and no file (never one with a short sheet).
      toastExportError(e);
      throw e;
    } finally {
      setExporting(false);
    }
  };

  const title = t("nav.reportsPayouts", "Pay-outs");
  if (authz.ready && !canSee) {
    return <Restricted title={title} who={t("reports.noAccess", "Your account can't open this report. The owner can give you access.")} />;
  }

  return (
    <Page>
      <PageHeader
        title={title}
        subtitle={
          <span className="inline-flex items-center gap-1.5">
            <CalendarRange aria-hidden className="size-3.5" />
            {/* No figure until there is one: "EGP 0.00 paid out" while loading, or for a period with none, says nothing. */}
            {data && !failed && totalCount > 0
              ? t("reports.payouts.subtitle", { count: totalCount, amount: fmtMoney(totalAmount), defaultValue: "{{amount}} paid out in {{count}} pay-outs" })
              : t("reports.payouts.subtitleIdle", "What the drawers' cash was paid out for")}
          </span>
        }
        actions={
          <ExportButton
            size="sm"
            onExport={runExport}
            sheets={[t("reports.payouts.byType", "By type"), t("reports.payouts.list", "Every pay-out")]}
            // The file's own size: every pay-out of the scope, whatever the list on screen holds.
            rowCount={data?.payout_rows ?? (list.data ? shown.length : null)}
            loading={exporting}
            // Off until the report and the list have answered, and off without a
            // report. A list refused for its length leaves it on: the file reads
            // the pay-outs a page at a time.
            disabled={!data || failed || report.isLoading || list.isLoading}
          />
        }
      />
      <ReportStack>
        <LedgerStrip items={kpis} />
        {reportRefused ? (
          <ErrorState message={t("reports.tills.rangeRefused", "Too many till sessions to list for this period. Choose a shorter date range.")} />
        ) : (
          <>
            <TrendCard
              report={data}
              state={cardState}
              granularity={granularity}
              onGranularityChange={(gran) => filters.set({ gran })}
              from={from}
              to={to}
            />
            <ChartGrid>
              <CashFlowCard report={data} state={cardState} />
              <StockItemsCard items={data?.stock_items ?? []} state={cardState} />
            </ChartGrid>
            {/* One branch in scope (or only one with pay-outs): its split by branch is the tiles again. */}
            {branchId === null && byBranch.length > 1 ? (
              <SplitCard
                title={t("reports.payouts.byBranch", "By branch")}
                nameLabel={t("reports.payouts.col.branch", "Branch")}
                rows={byBranch}
                types={types}
                loading={report.isLoading}
                error={report.isError}
                onRetry={cardState.onRetry}
              />
            ) : null}
            <SplitCard
              title={t("reports.payouts.byTeller", "By who recorded them")}
              nameLabel={t("reports.payouts.col.recordedBy", "Recorded by")}
              rows={byTeller}
              types={types}
              loading={report.isLoading}
              error={report.isError}
              onRetry={cardState.onRetry}
            />
          </>
        )}
        <PayoutsList
          rows={rows}
          shown={shown}
          loading={list.isLoading}
          error={listError}
          onRetry={listRefused ? undefined : () => void list.refetch()}
          filters={filters}
          showBranch={branchId === null}
        />
      </ReportStack>
    </Page>
  );
}
