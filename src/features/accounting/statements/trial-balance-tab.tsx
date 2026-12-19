import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/app/date-picker";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Skeleton } from "@/components/ui/skeleton";
import { useReportTrialBalance } from "@/data/api/generated/api";
import type { TrialBalance } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useExportLogo } from "@/hooks/use-export-logo";
import { exportFile, toastExportError } from "@/lib/excel";
import { fmtMoney } from "@/lib/format";
import { trialBalanceConfig } from "../exports";
import { ACCOUNT_TYPE_ORDER, EN, totalsBalance, yearRange } from "../lib";
import { NotSetUp } from "../parts";
import { statementsSearch } from "../search";
import { BalancedCheck, StatementNote, Th, useStatementBase } from "./shared";

export function TrialBalanceTab() {
  const { t } = useTranslation();
  const { orgId, branchId, settings, ready } = useStatementBase();
  const filters = useListFilters(statementsSearch);
  const logoUrl = useExportLogo();
  const range = { ...yearRange(), ...(filters.values.from ? { from: filters.values.from } : {}), ...(filters.values.to ? { to: filters.values.to } : {}) };
  const q = useReportTrialBalance(orgId, { from: range.from, to: range.to, ...(branchId ? { branch_id: branchId } : {}) } as never, { query: { enabled: ready } });

  if (settings.data && !settings.data.set_up) return <NotSetUp />;
  const onExport = async (pick: { sheet?: number }) => {
    if (!q.data) return;
    try { await exportFile(trialBalanceConfig(q.data, t as never, logoUrl), pick); } catch (e) { toastExportError(e); throw e; }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <DatePicker dateOnly value={range.from} onChange={(v) => filters.set({ from: v })} aria-label={t("accounting.common.from", "From")} />
        <DatePicker dateOnly value={range.to} onChange={(v) => filters.set({ to: v })} aria-label={t("accounting.common.to", "To")} />
        <div className="ms-auto"><ExportButton onExport={onExport} disabled={!q.data} label={t("accounting.common.exportCsv", "Export")} /></div>
      </div>
      {q.isError ? (
        <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : q.isLoading || !q.data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <StatementNote branchId={branchId} postedThrough={q.data.posted_through} />
          <TrialBalanceTable tb={q.data} />
        </>
      )}
    </div>
  );
}

/** Opening, period and closing, each as debit and credit, by account type; the server's totals under them. */
export function TrialBalanceTable({ tb }: { tb: TrialBalance }) {
  const { t } = useTranslation();
  const money = (n: number) => (n ? fmtMoney(n) : "");
  if (tb.rows.length === 0) return <EmptyState title={t("accounting.statements.noMovement", "No entries in this period.")} />;
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              <Th />
              <th colSpan={2} className="p-2 text-center font-normal">{t("accounting.statements.opening", "Opening")}</th>
              <th colSpan={2} className="p-2 text-center font-normal">{t("accounting.statements.period", "Period")}</th>
              <th colSpan={2} className="p-2 text-center font-normal">{t("accounting.common.closing", "Closing balance")}</th>
            </tr>
            <tr>
              <Th>{t("accounting.common.account", "Account")}</Th>
              {[0, 1, 2].flatMap((i) => [
                <Th key={`d${i}`} end>{t("accounting.common.debit", "Debit")}</Th>,
                <Th key={`c${i}`} end>{t("accounting.common.credit", "Credit")}</Th>,
              ])}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {ACCOUNT_TYPE_ORDER.flatMap((type) => {
              const rows = tb.rows.filter((r) => r.type === type);
              if (rows.length === 0) return [];
              return [
                <tr key={`h-${type}`} className="border-t bg-muted/20"><td colSpan={7} className="p-2 font-medium">{t(`accounting.accountTypes.${type}`, EN.accountTypes[type])}</td></tr>,
                ...rows.map((r) => (
                  <tr key={r.account_id} className="border-t" data-testid="tb-row">
                    <td className="p-2"><bdi className="text-muted-foreground">{r.code}</bdi> {r.name}</td>
                    <td className="p-2 text-end">{money(r.opening_debit)}</td>
                    <td className="p-2 text-end">{money(r.opening_credit)}</td>
                    <td className="p-2 text-end">{money(r.period_debit)}</td>
                    <td className="p-2 text-end">{money(r.period_credit)}</td>
                    <td className="p-2 text-end">{money(r.closing_debit)}</td>
                    <td className="p-2 text-end">{money(r.closing_credit)}</td>
                  </tr>
                )),
              ];
            })}
          </tbody>
          <tfoot className="tabular-nums font-semibold">
            <tr className="border-t-2" data-testid="tb-totals">
              <td className="p-2">{t("accounting.common.total", "Total")}</td>
              <td className="p-2 text-end">{fmtMoney(tb.totals.opening_debit)}</td>
              <td className="p-2 text-end">{fmtMoney(tb.totals.opening_credit)}</td>
              <td className="p-2 text-end">{fmtMoney(tb.totals.period_debit)}</td>
              <td className="p-2 text-end">{fmtMoney(tb.totals.period_credit)}</td>
              <td className="p-2 text-end">{fmtMoney(tb.totals.closing_debit)}</td>
              <td className="p-2 text-end">{fmtMoney(tb.totals.closing_credit)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <BalancedCheck balanced={totalsBalance(tb)} testId="tb-balanced" />
    </div>
  );
}
