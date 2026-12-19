/** Balances: per supplier, what we owe, what is overdue, what is on account, the last payment; total row; link to the statement. */
import { useTranslation } from "react-i18next";

import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useListSupplierBalances } from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useScope } from "@/data/scope/use-scope";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { exportFile, toastExportError, type ExcelColumn, type ExcelSheet } from "@/lib/excel";
import { fmtDate, fmtMoney } from "@/lib/format";
import { payablesSearch } from "./search";

export function BalancesTab() {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const { branchId } = useScope();
  const filters = useListFilters(payablesSearch);
  const logoUrl = useExportLogo();
  const q = useListSupplierBalances(orgId, { ...(branchId ? { branch_id: branchId } : {}) } as never, { query: { enabled: !!orgId } });

  if (q.isError) return <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (q.isLoading || !q.data) return <Skeleton className="h-64 w-full" />;
  const d = q.data;
  if (d.rows.length === 0) return <EmptyState title={t("payables.empty.rows", "Nothing for this period.")} />;

  const onExport = async (pick: { sheet?: number }) => {
    type R = (typeof d.rows)[number];
    const columns: ExcelColumn<R>[] = [
      { header: t("payables.col.supplier", "Supplier"), accessor: (r) => r.supplier_name, type: "text", width: 26 },
      { header: t("payables.col.weOwe", "We owe"), accessor: (r) => r.balance, type: "money", total: true, width: 16 },
      { header: t("payables.col.overdue", "Overdue"), accessor: (r) => r.overdue, type: "money", total: true, width: 16 },
      { header: t("payables.col.onAccount", "On account"), accessor: (r) => r.on_account, type: "money", total: true, width: 16 },
      { header: t("payables.col.lastPayment", "Last payment"), accessor: (r) => r.last_payment_on ?? "", type: "text", width: 16 },
    ];
    try {
      await exportFile({ filename: "Madar-Supplier-Balances", logoUrl, sheets: [{ name: t("payables.tabs.balances", "Balances"), title: t("payables.tabs.balances", "Balances"), columns, rows: d.rows, totals: true } as unknown as ExcelSheet<Record<string, unknown>>] }, pick);
    } catch (e) { toastExportError(e); throw e; }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end"><ExportButton onExport={onExport} rowCount={d.rows.length} /></div>
      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              <th className="p-2 text-start font-normal">{t("payables.col.supplier", "Supplier")}</th>
              <th className="p-2 text-end font-normal">{t("payables.col.weOwe", "We owe")}</th>
              <th className="p-2 text-end font-normal">{t("payables.col.overdue", "Overdue")}</th>
              <th className="p-2 text-end font-normal">{t("payables.col.onAccount", "On account")}</th>
              <th className="p-2 text-start font-normal">{t("payables.col.lastPayment", "Last payment")}</th>
              <th />
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {d.rows.map((r) => (
              <tr key={r.supplier_id} className="border-t">
                <td className="p-2 font-medium">{r.supplier_name}</td>
                <td className="p-2 text-end">{fmtMoney(r.balance)}</td>
                <td className="p-2 text-end">{r.overdue ? fmtMoney(r.overdue) : "—"}</td>
                <td className="p-2 text-end">{r.on_account ? fmtMoney(r.on_account) : "—"}</td>
                <td className="p-2">{r.last_payment_on ? `${fmtDate(r.last_payment_on)} · ${fmtMoney(r.last_payment_amount)}` : "—"}</td>
                <td className="p-2 text-end"><Button variant="ghost" size="sm" onClick={() => filters.set({ tab: "statement", supplier: r.supplier_id })}>{t("payables.action.viewStatement", "Statement")}</Button></td>
              </tr>
            ))}
          </tbody>
          <tfoot className="font-semibold tabular-nums">
            <tr className="border-t-2">
              <td className="p-2">{t("payables.balances.total", "Total")}</td>
              <td className="p-2 text-end">{fmtMoney(d.total_balance)}</td>
              <td className="p-2 text-end">{fmtMoney(d.total_overdue)}</td>
              <td colSpan={3} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
