/**
 * Statement: one supplier, a date range and a delivery place. Date / Document /
 * Delivered to / Debit (we owe less) / Credit (we owe more) / Balance, a totals
 * row and the formula in words. Worked out from the documents, never typed.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Send } from "lucide-react";

import { DatePicker } from "@/components/app/date-picker";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useGetSupplierStatement } from "@/data/api/generated/api";
import type { SupplierStatement } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useExportLogo } from "@/hooks/use-export-logo";
import { exportFile, toastExportError } from "@/lib/excel";
import { businessDate, fmtDate, fmtMoney } from "@/lib/format";
import { documentText, shareStatementPdf, statementConfig } from "./exports";
import { statementTotals } from "./lib";
import { SupplierPicker, useBranchOptions } from "./parts";
import { payablesSearch } from "./search";

export const statementDefaults = () => ({ from: `${businessDate().slice(0, 4)}-01-01`, to: businessDate() });

export function StatementTab() {
  const { t } = useTranslation();
  const filters = useListFilters(payablesSearch);
  const f = filters.values;
  const d = statementDefaults();
  const from = f.from || d.from;
  const to = f.to || d.to;
  const supplierId = f.supplier || null;
  const branches = useBranchOptions();
  const logoUrl = useExportLogo();
  const [sending, setSending] = useState(false);
  const q = useGetSupplierStatement(supplierId ?? "", { from, to, ...(f.place ? { branch_id: f.place } : {}) } as never, { query: { enabled: !!supplierId } });
  const s = q.data;
  const tt = t as never;

  const onExport = async (pick: { sheet?: number }) => {
    if (!s) return;
    try { await exportFile(statementConfig(s, tt, logoUrl), pick); } catch (e) { toastExportError(e); throw e; }
  };
  const send = async () => {
    if (!s) return;
    setSending(true);
    try { await shareStatementPdf(statementConfig(s, tt, logoUrl)); } catch (e) { toast.error(getErrorMessage(e)); } finally { setSending(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-64"><SupplierPicker value={supplierId} onChange={(id) => filters.set({ supplier: id })} /></div>
        <DatePicker dateOnly value={from} onChange={(v) => filters.set({ from: v })} aria-label={t("payables.field.from", "From")} />
        <DatePicker dateOnly value={to} onChange={(v) => filters.set({ to: v })} aria-label={t("payables.field.to", "To")} />
        <Select value={f.place || "all"} onValueChange={(v) => filters.set({ place: v === "all" ? "" : v })}>
          <SelectTrigger className="h-9 w-52" aria-label={t("payables.col.deliveredTo", "Delivered to")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("payables.statement.allPlaces", "All delivery places")}</SelectItem>
            {branches.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="ms-auto flex gap-2">
          <ExportButton onExport={onExport} rowCount={s?.lines.length} disabled={!s} label={t("payables.action.export", "Export")} />
          <Button variant="outline" loading={sending} disabled={!s} onClick={() => void send()}><Send className="size-4" /> {t("payables.action.sendToSupplier", "Send to supplier")}</Button>
        </div>
      </div>

      {!supplierId ? (
        <EmptyState title={t("payables.statement.pickSupplier", "Pick a supplier")} />
      ) : q.isError ? (
        <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : q.isLoading || !s ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <StatementTable s={s} />
      )}
    </div>
  );
}

export function StatementTable({ s }: { s: SupplierStatement }) {
  const { t } = useTranslation();
  const totals = statementTotals(s);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {s.supplier_name}{s.supplier_tax_id ? ` · ${t("payables.statement.taxId", "Tax registration number")} ${s.supplier_tax_id}` : ""}
      </p>
      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              <th className="p-2 text-start font-normal">{t("payables.col.date", "Date")}</th>
              <th className="p-2 text-start font-normal">{t("payables.col.document", "Document")}</th>
              <th className="p-2 text-start font-normal">{t("payables.col.deliveredTo", "Delivered to")}</th>
              <th className="p-2 text-end font-normal">{t("payables.col.debit", "Debit")} <span className="text-xs">({t("payables.col.debitHint", "we owe less")})</span></th>
              <th className="p-2 text-end font-normal">{t("payables.col.credit", "Credit")} <span className="text-xs">({t("payables.col.creditHint", "we owe more")})</span></th>
              <th className="p-2 text-end font-normal">{t("payables.col.balance", "Balance")}</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            <tr className="border-t">
              <td className="p-2">{fmtDate(s.from)}</td>
              <td className="p-2" colSpan={4}>{t("payables.statement.openingRow", "Opening balance")}</td>
              <td className="p-2 text-end">{fmtMoney(s.opening_balance)}</td>
            </tr>
            {s.lines.map((l, i) => (
              <tr key={i} className="border-t">
                <td className="p-2">{fmtDate(l.date)}</td>
                <td className="p-2">{documentText(l, t as never)}</td>
                <td className="p-2">{l.delivered_to.join(", ")}</td>
                <td className="p-2 text-end">{l.debit ? fmtMoney(l.debit) : ""}</td>
                <td className="p-2 text-end">{l.credit ? fmtMoney(l.credit) : ""}</td>
                <td className="p-2 text-end">{fmtMoney(l.balance)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="tabular-nums font-semibold">
            <tr className="border-t-2" data-testid="statement-totals">
              <td className="p-2" colSpan={3}>{t("payables.statement.totalsRow", "Totals and closing balance")}</td>
              <td className="p-2 text-end">{fmtMoney(totals.debit)}</td>
              <td className="p-2 text-end">{fmtMoney(totals.credit)}</td>
              <td className="p-2 text-end">{fmtMoney(totals.closing)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-sm text-muted-foreground" data-testid="statement-formula">
        {t("payables.statement.formula", "Closing balance = opening + credits − debits: {{opening}} + {{credit}} − {{debit}} = {{closing}}. Worked out from the documents, never typed in.", {
          opening: fmtMoney(totals.opening), credit: fmtMoney(totals.credit), debit: fmtMoney(totals.debit), closing: fmtMoney(totals.closing),
        })}
      </p>
    </div>
  );
}
