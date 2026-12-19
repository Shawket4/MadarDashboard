import { Fragment } from "react";
import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/app/date-picker";
import { ErrorState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Skeleton } from "@/components/ui/skeleton";
import { useReportBalanceSheet } from "@/data/api/generated/api";
import type { BalanceSheet, BsRow } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useExportLogo } from "@/hooks/use-export-logo";
import { exportFile, toastExportError } from "@/lib/excel";
import { businessDate, fmtMoney } from "@/lib/format";
import { balanceSheetConfig } from "../exports";
import { NotSetUp } from "../parts";
import { statementsSearch } from "../search";
import { BalancedCheck, StatementNote, Th, useStatementBase } from "./shared";

export function BalanceSheetTab() {
  const { t } = useTranslation();
  const { orgId, branchId, settings, ready } = useStatementBase();
  const filters = useListFilters(statementsSearch);
  const logoUrl = useExportLogo();
  const asOf = filters.values.asOf || businessDate();
  const q = useReportBalanceSheet(orgId, { as_of: asOf, ...(branchId ? { branch_id: branchId } : {}) } as never, { query: { enabled: ready } });

  if (settings.data && !settings.data.set_up) return <NotSetUp />;
  const onExport = async (pick: { sheet?: number }) => {
    if (!q.data) return;
    try { await exportFile(balanceSheetConfig(q.data, t as never, logoUrl), pick); } catch (e) { toastExportError(e); throw e; }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <DatePicker dateOnly value={asOf} onChange={(v) => filters.set({ asOf: v })} aria-label={t("accounting.bs.asOfLabel", "As of")} />
        <div className="ms-auto"><ExportButton onExport={onExport} disabled={!q.data} label={t("accounting.common.exportCsv", "Export")} /></div>
      </div>
      {q.isError ? (
        <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : q.isLoading || !q.data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <StatementNote branchId={branchId} postedThrough={q.data.posted_through} />
          <BalanceSheetTable bs={q.data} />
        </>
      )}
    </div>
  );
}

/** Assets, liabilities and equity, with both earnings lines in equity, as the server worked them out. */
export function BalanceSheetTable({ bs }: { bs: BalanceSheet }) {
  const { t } = useTranslation();
  const rows = (list: BsRow[]) =>
    list.map((r, i) => (
      <tr key={`${r.account_id ?? r.name}-${i}`} className="border-t" data-testid="bs-row">
        <td className="p-2 ps-6">{r.code ? <bdi className="text-muted-foreground">{r.code}</bdi> : null} {r.name}</td>
        <td className="p-2 text-end">{fmtMoney(r.amount)}</td>
      </tr>
    ));
  const head = (key: string, fb: string) => <tr className="border-t bg-muted/20"><td colSpan={2} className="p-2 font-medium">{t(`accounting.bs.${key}`, fb)}</td></tr>;
  const total = (label: string, amount: number, id: string) => (
    <tr className="border-t font-medium" data-testid={id}><td className="p-2">{label}</td><td className="p-2 text-end">{fmtMoney(amount)}</td></tr>
  );
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr><Th>{t("accounting.common.account", "Account")}</Th><Th end>{t("accounting.statements.amount", "Amount")}</Th></tr>
          </thead>
          <tbody className="tabular-nums">
            <Fragment>
              {head("assets", "Assets")}
              {rows(bs.assets)}
              {total(t("accounting.bs.totalAssets", "Total assets"), bs.total_assets, "bs-total-assets")}
            </Fragment>
            <Fragment>
              {head("liabilities", "Liabilities")}
              {rows(bs.liabilities)}
              {total(t("accounting.bs.totalLiabilities", "Total liabilities"), bs.total_liabilities, "bs-total-liabilities")}
            </Fragment>
            <Fragment>
              {head("equity", "Equity")}
              {/* The server also lists the two earnings lines in `equity` (no account); they are shown below, translated. */}
              {rows(bs.equity.filter((r) => r.account_id != null))}
              <tr className="border-t" data-testid="bs-current-earnings"><td className="p-2 ps-6">{t("accounting.bs.currentYearEarnings", "Current year earnings")}</td><td className="p-2 text-end">{fmtMoney(bs.current_year_earnings)}</td></tr>
              <tr className="border-t" data-testid="bs-prior-earnings"><td className="p-2 ps-6">{t("accounting.bs.priorYearsEarnings", "Prior years' earnings")}</td><td className="p-2 text-end">{fmtMoney(bs.prior_years_earnings)}</td></tr>
              {total(t("accounting.bs.totalEquity", "Total equity"), bs.total_equity, "bs-total-equity")}
            </Fragment>
          </tbody>
          <tfoot className="tabular-nums font-semibold">
            <tr className="border-t-2" data-testid="bs-total-le"><td className="p-2">{t("accounting.bs.totalLiabilitiesAndEquity", "Total liabilities and equity")}</td><td className="p-2 text-end">{fmtMoney(bs.total_liabilities_and_equity)}</td></tr>
          </tfoot>
        </table>
      </div>
      <BalancedCheck balanced={bs.balanced} testId="bs-balanced" />
    </div>
  );
}
