import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/app/date-picker";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Skeleton } from "@/components/ui/skeleton";
import { useReportVatSummary } from "@/data/api/generated/api";
import type { VatSummary } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useExportLogo } from "@/hooks/use-export-logo";
import { exportFile, toastExportError } from "@/lib/excel";
import { fmtDate, fmtMoney } from "@/lib/format";
import { vatConfig } from "../exports";
import { monthStart, yearRange } from "../lib";
import { NotSetUp } from "../parts";
import { statementsSearch } from "../search";
import { StatementNote, Th, useStatementBase } from "./shared";

export function VatTab() {
  const { t } = useTranslation();
  const { orgId, branchId, settings, ready } = useStatementBase();
  const filters = useListFilters(statementsSearch);
  const logoUrl = useExportLogo();
  const range = { ...yearRange(), ...(filters.values.from ? { from: filters.values.from } : {}), ...(filters.values.to ? { to: filters.values.to } : {}) };
  const q = useReportVatSummary(orgId, { from: range.from, to: range.to, ...(branchId ? { branch_id: branchId } : {}) } as never, { query: { enabled: ready } });

  if (settings.data && !settings.data.set_up) return <NotSetUp />;
  const onExport = async (pick: { sheet?: number }) => {
    if (!q.data) return;
    try { await exportFile(vatConfig(q.data, t as never, logoUrl), pick); } catch (e) { toastExportError(e); throw e; }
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
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          <StatementNote branchId={branchId} postedThrough={settings.data?.posted_through} />
          <VatTable vat={q.data} />
        </>
      )}
    </div>
  );
}

/** One row a month: VAT charged on sales, VAT paid on purchases, and what is due. The server's totals close it. */
export function VatTable({ vat }: { vat: VatSummary }) {
  const { t, i18n } = useTranslation();
  const monthName = (m: string) => new Intl.DateTimeFormat(i18n.language.startsWith("ar") ? "ar-EG" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${monthStart(m)}T00:00:00Z`));
  if (vat.months.length === 0) return <EmptyState title={t("accounting.statements.noMovement", "No entries in this period.")} />;
  return (
    <div className="overflow-x-auto rounded-2xl border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-muted-foreground">
          <tr>
            <Th>{t("accounting.vat.month", "Month")}</Th>
            <Th end>{t("accounting.vat.output", "VAT output")}</Th>
            <Th end>{t("accounting.vat.input", "VAT input")}</Th>
            <Th end>{t("accounting.vat.netDue", "Net due")}</Th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {vat.months.map((m) => (
            <tr key={m.month} className="border-t" data-testid="vat-row">
              <td className="p-2" title={fmtDate(monthStart(m.month))}>{monthName(m.month)}</td>
              <td className="p-2 text-end">{fmtMoney(m.output_vat)}</td>
              <td className="p-2 text-end">{fmtMoney(m.input_vat)}</td>
              <td className="p-2 text-end">{fmtMoney(m.net_due)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="tabular-nums font-semibold">
          <tr className="border-t-2" data-testid="vat-totals">
            <td className="p-2">{t("accounting.common.total", "Total")}</td>
            <td className="p-2 text-end">{fmtMoney(vat.output_vat)}</td>
            <td className="p-2 text-end">{fmtMoney(vat.input_vat)}</td>
            <td className="p-2 text-end">{fmtMoney(vat.net_due)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
