import { Fragment } from "react";
import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/app/date-picker";
import { ErrorState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useReportProfitLoss } from "@/data/api/generated/api";
import type { ProfitLoss } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useExportLogo } from "@/hooks/use-export-logo";
import { exportFile, toastExportError } from "@/lib/excel";
import { fmtMoney } from "@/lib/format";
import { profitLossConfig } from "../exports";
import { EN, yearBefore, yearRange } from "../lib";
import { NotSetUp } from "../parts";
import { statementsSearch } from "../search";
import { StatementNote, Th, useStatementBase } from "./shared";
import { PL_ORDER, compareOf } from "./pl-lib";

export function ProfitLossTab() {
  const { t } = useTranslation();
  const { orgId, branchId, settings, ready } = useStatementBase();
  const filters = useListFilters(statementsSearch);
  const f = filters.values;
  const logoUrl = useExportLogo();
  const range = { ...yearRange(), ...(f.from ? { from: f.from } : {}), ...(f.to ? { to: f.to } : {}) };
  const cmp = { from: f.cfrom || yearBefore(range.from), to: f.cto || yearBefore(range.to) };
  // By branch splits a consolidated report: with one branch picked it has nothing to split.
  const split = f.byBranch && !branchId;
  const q = useReportProfitLoss(
    orgId,
    {
      from: range.from, to: range.to,
      ...(branchId ? { branch_id: branchId } : {}),
      ...(f.compare ? { compare_from: cmp.from, compare_to: cmp.to } : {}),
      ...(split ? { by_branch: true } : {}),
    } as never,
    { query: { enabled: ready } },
  );

  if (settings.data && !settings.data.set_up) return <NotSetUp />;
  const onExport = async (pick: { sheet?: number }) => {
    if (!q.data) return;
    try { await exportFile(profitLossConfig(q.data, t as never, logoUrl), pick); } catch (e) { toastExportError(e); throw e; }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <DatePicker dateOnly value={range.from} onChange={(v) => filters.set({ from: v })} aria-label={t("accounting.common.from", "From")} />
        <DatePicker dateOnly value={range.to} onChange={(v) => filters.set({ to: v })} aria-label={t("accounting.common.to", "To")} />
        <div className="flex items-center gap-2">
          <Switch id="pl-compare" checked={f.compare} onCheckedChange={(v) => filters.set({ compare: v })} />
          <Label htmlFor="pl-compare" className="font-normal">{t("accounting.pl.compare", "Compare with")}</Label>
        </div>
        {f.compare ? (
          <>
            <DatePicker dateOnly value={cmp.from} onChange={(v) => filters.set({ cfrom: v })} aria-label={t("accounting.pl.compareFrom", "Comparison from")} />
            <DatePicker dateOnly value={cmp.to} onChange={(v) => filters.set({ cto: v })} aria-label={t("accounting.pl.compareTo", "Comparison to")} />
          </>
        ) : null}
        {!branchId ? (
          <div className="flex items-center gap-2">
            <Switch id="pl-by-branch" checked={f.byBranch} onCheckedChange={(v) => filters.set({ byBranch: v })} />
            <Label htmlFor="pl-by-branch" className="font-normal">{t("accounting.pl.byBranch", "By branch")}</Label>
          </div>
        ) : null}
        <div className="ms-auto"><ExportButton onExport={onExport} disabled={!q.data} label={t("accounting.common.exportCsv", "Export")} /></div>
      </div>
      {q.isError ? (
        <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : q.isLoading || !q.data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <StatementNote branchId={branchId} postedThrough={q.data.posted_through} />
          <ProfitLossTable pl={q.data} />
        </>
      )}
    </div>
  );
}

/**
 * The server's sections and running figures, laid out in the order a profit and
 * loss reads. Nothing is added up here: a negative net profit is shown as sent.
 */
export function ProfitLossTable({ pl }: { pl: ProfitLoss }) {
  const { t } = useTranslation();
  const compare = pl.compare_from != null;
  const branches = pl.branches ?? [];
  const sections = new Map(pl.sections.map((s) => [s.key, s]));
  const cols = 2 + (compare ? 1 : 0) + branches.length;
  const money = (n: number | null | undefined) => (n == null ? "" : fmtMoney(n));
  return (
    <div className="overflow-x-auto rounded-2xl border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-muted-foreground">
          <tr>
            <Th>{t("accounting.common.account", "Account")}</Th>
            <Th end>{t("accounting.statements.amount", "Amount")}</Th>
            {compare ? <Th end>{t("accounting.statements.compare", "Comparison")}</Th> : null}
            {branches.map((b) => <Th key={b.branch_id} end>{b.branch_name}</Th>)}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {PL_ORDER.map((item) => {
            if (item.kind === "total") {
              return (
                <tr key={item.key} className="border-t-2 font-semibold" data-testid={`pl-${item.key}`}>
                  <td className="p-2">{t(`accounting.pl.totals.${item.key}`, EN.plTotals[item.key])}</td>
                  <td className="p-2 text-end">{fmtMoney(pl[item.key])}</td>
                  {compare ? <td className="p-2 text-end">{money(compareOf(pl, item.key))}</td> : null}
                  {branches.map((b) => <td key={b.branch_id} />)}
                </tr>
              );
            }
            const s = sections.get(item.key);
            if (!s) return null;
            return (
              <Fragment key={s.key}>
                <tr className="border-t bg-muted/20"><td colSpan={cols} className="p-2 font-medium">{t(`accounting.pl.sections.${s.key}`, EN.plSections[s.key])}</td></tr>
                {s.rows.map((r) => (
                  <tr key={r.account_id} className="border-t" data-testid="pl-row">
                    <td className="p-2 ps-6"><bdi className="text-muted-foreground">{r.code}</bdi> {r.name}</td>
                    <td className="p-2 text-end">{fmtMoney(r.amount)}</td>
                    {compare ? <td className="p-2 text-end">{money(r.compare_amount)}</td> : null}
                    {branches.map((b) => <td key={b.branch_id} className="p-2 text-end">{money(r.by_branch?.find((x) => x.branch_id === b.branch_id)?.amount)}</td>)}
                  </tr>
                ))}
                <tr className="border-t font-medium" data-testid={`pl-total-${s.key}`}>
                  <td className="p-2">{t("accounting.common.total", "Total")} · {t(`accounting.pl.sections.${s.key}`, EN.plSections[s.key])}</td>
                  <td className="p-2 text-end">{fmtMoney(s.total)}</td>
                  {compare ? <td className="p-2 text-end">{money(s.compare_total)}</td> : null}
                  {branches.map((b) => <td key={b.branch_id} />)}
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
