/** Aging: what we owe, by how late it is, as of a date. On-account credit shown apart. */
import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/app/date-picker";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetPayablesAging } from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useScope } from "@/data/scope/use-scope";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { exportFile, toastExportError, type ExcelColumn, type ExcelSheet } from "@/lib/excel";
import { businessDate, fmtMoney } from "@/lib/format";
import { payablesSearch } from "./search";

const BUCKETS = [
  ["not_due", "payables.aging.notDue", "Not due"],
  ["d1_30", "payables.aging.d1_30", "1–30 days"],
  ["d31_60", "payables.aging.d31_60", "31–60"],
  ["d61_90", "payables.aging.d61_90", "61–90"],
  ["d90_plus", "payables.aging.d90_plus", "90+"],
] as const;

export function AgingTab() {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const { branchId } = useScope();
  const filters = useListFilters(payablesSearch);
  const logoUrl = useExportLogo();
  const today = businessDate();
  const asOf = filters.values.asOf || today;
  const q = useGetPayablesAging(orgId, { as_of: asOf, ...(branchId ? { branch_id: branchId } : {}) } as never, { query: { enabled: !!orgId } });

  const onExport = async (pick: { sheet?: number }) => {
    if (!q.data) return;
    type R = (typeof q.data.rows)[number];
    const columns: ExcelColumn<R>[] = [
      { header: t("payables.col.supplier", "Supplier"), accessor: (r) => r.supplier_name, type: "text", width: 26 },
      ...BUCKETS.map(([k, key, fb]) => ({ header: t(key, fb), accessor: (r: R) => r[k], type: "money" as const, total: true, width: 14 })),
      { header: t("payables.col.onAccount", "On account"), accessor: (r) => -r.on_account, type: "money", total: true, width: 14 },
      { header: t("payables.col.weOwe", "We owe"), accessor: (r) => r.total, type: "money", total: true, width: 16 },
    ];
    try {
      await exportFile({ filename: "Madar-Payables-Aging", logoUrl, sheets: [{ name: t("payables.tabs.aging", "Aging"), title: t("payables.tabs.aging", "Aging"), subtitle: `${t("payables.field.asOf", "As of")} ${asOf}`, columns, rows: q.data.rows, totals: true } as unknown as ExcelSheet<Record<string, unknown>>] }, pick);
    } catch (e) { toastExportError(e); throw e; }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          {t("payables.field.asOf", "As of")}
          <DatePicker dateOnly value={asOf} onChange={(v) => filters.set({ asOf: v === today ? "" : v })} disableFuture />
        </label>
        <div className="ms-auto"><ExportButton onExport={onExport} rowCount={q.data?.rows.length} disabled={!q.data?.rows.length} /></div>
      </div>
      {asOf !== today ? <p className="text-xs text-muted-foreground">{t("payables.aging.pastDateHint", "For a past date, only payments made up to that date count. Money not set against a bill shows as on account.")}</p> : null}
      {q.isError ? (
        <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : q.isLoading || !q.data ? (
        <Skeleton className="h-64 w-full" />
      ) : q.data.rows.length === 0 ? (
        <EmptyState title={t("payables.empty.rows", "Nothing for this period.")} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground">
              <tr>
                <th className="p-2 text-start font-normal">{t("payables.col.supplier", "Supplier")}</th>
                {BUCKETS.map(([k, key, fb]) => <th key={k} className="p-2 text-end font-normal">{t(key, fb)}</th>)}
                <th className="p-2 text-end font-normal">{t("payables.col.onAccount", "On account")}</th>
                <th className="p-2 text-end font-normal">{t("payables.col.weOwe", "We owe")}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {q.data.rows.map((r) => (
                <tr key={r.supplier_id} className="border-t">
                  <td className="p-2 font-medium">{r.supplier_name}</td>
                  {BUCKETS.map(([k]) => <td key={k} className="p-2 text-end">{r[k] ? fmtMoney(r[k]) : "—"}</td>)}
                  <td className="p-2 text-end">{r.on_account ? fmtMoney(-r.on_account) : "—"}</td>
                  <td className="p-2 text-end font-medium">{fmtMoney(r.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="font-semibold tabular-nums">
              <tr className="border-t-2">
                <td className="p-2">{t("payables.balances.total", "Total")}</td>
                {BUCKETS.map(([k]) => <td key={k} className="p-2 text-end">{fmtMoney(q.data.totals[k])}</td>)}
                <td className="p-2 text-end">{fmtMoney(-q.data.totals.on_account)}</td>
                <td className="p-2 text-end">{fmtMoney(q.data.totals.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
