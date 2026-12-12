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
  Landmark,
  Package,
  Receipt,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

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
import { PAYOUT_TYPE_KEYS, payoutTypeLabel, type PayoutTypeKey } from "@/features/tills/payout-types";
import { isRangeRefused } from "../tills/lib";
import { ChartGrid, ReportStack } from "../operations/report-kit";
import { payoutsReportSearch } from "../search";
import { changeOf, figuresByType, filterRows, splitRows, typesPresent, type Change, type Granularity } from "./lib";
import { PayoutsList } from "./payouts-list";
import { payoutRowsParams, payoutsParams } from "./queries";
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
  const granularity: Granularity = filters.values.gran;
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
  const shown = useMemo(() => filterRows(rows, { type: f.type, teller: f.teller, item: f.item, q: f.q }), [rows, f.type, f.teller, f.item, f.q]);

  // A refused range (400: over 5000 pay-outs, or the period backwards) is the
  // person's to fix by shortening the period: say so, with no Retry.
  const listRefused = isRangeRefused(list.error);
  const listError: unknown = listRefused
    ? t("reports.payouts.rangeRefused", "Too many pay-outs to list for this period. Choose a shorter date range.")
    : list.error;

  const cur = useMemo(() => figuresByType(data?.totals ?? []), [data]);
  const prev = useMemo(() => figuresByType(data?.previous_totals ?? []), [data]);
  const types = useMemo(() => typesPresent(data?.totals ?? []), [data]);
  const byBranch = useMemo(() => splitRows(data?.by_branch ?? [], (r) => r.branch_id, (r) => r.branch_name), [data]);
  const byTeller = useMemo(() => splitRows(data?.by_teller ?? [], (r) => r.teller_id, (r) => r.teller_name || "—"), [data]);
  const totalAmount = data?.totals.reduce((s, r) => s + r.amount, 0) ?? 0;
  const totalCount = data?.totals.reduce((s, r) => s + r.count, 0) ?? 0;

  const failed = report.isError;
  const hasPrevious = !!data?.previous_from;
  const kpis: LedgerItem[] = PAYOUT_TYPE_KEYS.map((key) => {
    const c = cur.get(key) ?? { amount: 0, count: 0 };
    const p = prev.get(key)?.amount ?? 0;
    // A failed load reads "—", never a zero.
    return failed
      ? { key, label: payoutTypeLabel(t, key), icon: ICONS[key], value: "—" }
      : {
          key,
          label: payoutTypeLabel(t, key),
          icon: ICONS[key],
          value: c.amount,
          formatType: "money",
          loading: report.isLoading,
          hint: <TileHint pays={c.count} change={changeOf(c.amount, p, hasPrevious)} previous={p} />,
        };
  });
  const cardState = { loading: report.isLoading, error: report.isError, onRetry: () => void report.refetch() };

  const runExport = async (pick?: ExportPick) => {
    setExporting(true);
    try {
      const listCols: ExcelColumn<PayoutRow>[] = [
        { header: t("reports.tills.businessDate", "Business date"), accessor: (r) => r.business_date, type: "text" },
        { header: t("reports.payouts.col.when", "When"), accessor: (r) => r.created_at, type: "dateTime" },
        { header: t("reports.tills.branch", "Branch"), accessor: (r) => r.branch_name, type: "text" },
        { header: t("reports.tills.branchRef", "Branch ref."), accessor: (r) => r.branch_code, type: "text" },
        { header: t("reports.payouts.col.recordedBy", "Recorded by"), accessor: (r) => r.teller_name, type: "text" },
        { header: t("reports.payouts.col.type", "Type"), accessor: (r) => payoutTypeLabel(t, r.payout_type), type: "text" },
        { header: t("reports.payouts.col.item", "Item"), accessor: (r) => r.payout_item_name ?? "", type: "text" },
        { header: t("reports.payouts.col.note", "Note"), accessor: (r) => r.note, type: "text" },
        { header: t("reports.payouts.col.amount", "Amount"), accessor: (r) => r.amount, type: "money" },
        { header: t("reports.payouts.corrected", "Corrected"), accessor: (r) => r.corrected, type: "bool" },
        { header: t("reports.payouts.expenseAdvance", "Expense advance"), accessor: (r) => r.expense_advance, type: "bool" },
      ];
      type TypeLine = { key: PayoutTypeKey; amount: number; count: number; previous: number };
      const typeLines: TypeLine[] = PAYOUT_TYPE_KEYS.map((key) => ({
        key,
        amount: cur.get(key)?.amount ?? 0,
        count: cur.get(key)?.count ?? 0,
        previous: prev.get(key)?.amount ?? 0,
      }));
      const typeCols: ExcelColumn<TypeLine>[] = [
        { header: t("reports.payouts.col.type", "Type"), accessor: (r) => payoutTypeLabel(t, r.key), type: "text", width: 22 },
        { header: t("reports.payouts.countCol", "Pay-outs"), accessor: (r) => r.count, type: "integer", total: true },
        { header: t("reports.payouts.col.amount", "Amount"), accessor: (r) => r.amount, type: "money", total: true },
        ...(hasPrevious
          ? [{ header: t("reports.payouts.previousPeriod", "Previous period"), accessor: (r: TypeLine) => r.previous, type: "money" as const, total: true }]
          : []),
      ];
      const title = t("nav.reportsPayouts", "Pay-outs");
      const period = t("reports.payouts.period", { from: fmtDate(from), to: fmtDate(to), defaultValue: "{{from}} to {{to}}" });
      await exportFile(
        {
          filename: `Madar-${title}`,
          logoUrl,
          sheets: [
            {
              name: t("reports.payouts.list", "Every pay-out"),
              title,
              subtitle: period,
              rows: shown as unknown as Record<string, unknown>[],
              columns: listCols as unknown as ExcelColumn<Record<string, unknown>>[],
            },
            {
              name: t("reports.payouts.byType", "By type"),
              title,
              subtitle: period,
              rows: typeLines as unknown as Record<string, unknown>[],
              columns: typeCols as unknown as ExcelColumn<Record<string, unknown>>[],
              totals: true,
            },
          ],
        },
        pick,
      );
    } catch (e) {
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
            {/* No figure until there is one: "EGP 0.00 paid out" while loading is a false report. */}
            {data && !failed
              ? t("reports.payouts.subtitle", { count: totalCount, amount: fmtMoney(totalAmount), defaultValue: "{{amount}} paid out in {{count}} pay-outs" })
              : t("reports.payouts.subtitleIdle", "What the drawers' cash was paid out for")}
          </span>
        }
        actions={
          <ExportButton
            size="sm"
            onExport={runExport}
            sheets={[t("reports.payouts.list", "Every pay-out"), t("reports.payouts.byType", "By type")]}
            rowCount={shown.length}
            loading={exporting}
            disabled={!data && rows.length === 0}
          />
        }
      />
      <ReportStack>
        <LedgerStrip items={kpis} />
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
        {/* One branch in scope: its split by branch is the tiles again. */}
        {branchId === null ? (
          <SplitCard
            title={t("reports.payouts.byBranch", "By branch")}
            nameLabel={t("reports.tills.branch", "Branch")}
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
        <PayoutsList
          rows={rows}
          shown={shown}
          loading={list.isLoading}
          error={listError}
          onRetry={listRefused ? undefined : () => void list.refetch()}
          filters={filters}
        />
      </ReportStack>
    </Page>
  );
}
