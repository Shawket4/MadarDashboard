/**
 * General ledger: one account over a date range. Opening balance, every line
 * with its running balance, the period's totals and the closing balance, all as
 * the server worked them out. A line opens its entry (the journal's drawer).
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/app/date-picker";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Page, PageHeader } from "@/components/app/page";
import { Skeleton } from "@/components/ui/skeleton";
import { exportGeneralLedger, useReportGeneralLedger } from "@/data/api/generated/api";
import type { GeneralLedger } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useScope } from "@/data/scope/use-scope";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { exportFile, toastExportError } from "@/lib/excel";
import { fmtDate, fmtMoney } from "@/lib/format";
import { ledgerConfig } from "../exports";
import { EntryDrawer } from "../journal/entry-drawer";
import { defaultRange } from "../lib";
import { AccountPicker, EntryKindPill, NotSetUp, PostedThrough, sourceText, useAccountingSettings } from "../parts";
import { ledgerSearch } from "../search";

export function LedgerPage() {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const { branchId } = useScope();
  const filters = useListFilters(ledgerSearch);
  const f = filters.values;
  const logoUrl = useExportLogo();
  const settings = useAccountingSettings();
  const range = { ...defaultRange(), ...(f.from ? { from: f.from } : {}), ...(f.to ? { to: f.to } : {}) };
  const [openId, setOpenId] = useState<string | null>(null);

  const ready = !!orgId && settings.data?.set_up === true && !!f.account;
  const q = useReportGeneralLedger(
    orgId,
    { account_id: f.account, from: range.from, to: range.to, ...(branchId ? { branch_id: branchId } : {}) } as never,
    { query: { enabled: ready } },
  );

  const onExport = async (pick: { sheet?: number }) => {
    if (!orgId) return;
    try {
      const rows = await exportGeneralLedger(orgId, {
        from: range.from, to: range.to, ...(f.account ? { account_id: f.account } : {}), ...(branchId ? { branch_id: branchId } : {}),
      } as never);
      await exportFile(ledgerConfig(rows, range, t as never, logoUrl), pick);
    } catch (e) {
      toastExportError(e);
      throw e;
    }
  };

  const notSetUp = settings.data && !settings.data.set_up;

  return (
    <Page>
      <PageHeader
        title={t("accounting.ledger.title", "General ledger")}
        subtitle={<PostedThrough date={settings.data?.posted_through} />}
        actions={notSetUp ? undefined : <ExportButton onExport={onExport} label={t("accounting.common.exportCsv", "Export")} />}
      />
      {notSetUp ? (
        <NotSetUp />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-72"><AccountPicker value={f.account || null} onChange={(id) => filters.set({ account: id })} /></div>
            <DatePicker dateOnly value={range.from} onChange={(v) => filters.set({ from: v })} aria-label={t("accounting.common.from", "From")} />
            <DatePicker dateOnly value={range.to} onChange={(v) => filters.set({ to: v })} aria-label={t("accounting.common.to", "To")} />
          </div>
          {!f.account ? (
            <EmptyState title={t("accounting.ledger.pickAccountFirst", "Pick an account to see its ledger.")} />
          ) : q.isError ? (
            <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />
          ) : q.isLoading || !q.data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <LedgerTable ledger={q.data} onOpen={setOpenId} />
          )}
        </div>
      )}
      <EntryDrawer entryId={openId} onOpenChange={(o) => !o && setOpenId(null)} onOpenEntry={setOpenId} />
    </Page>
  );
}

export function LedgerTable({ ledger, onOpen }: { ledger: GeneralLedger; onOpen: (entryId: string) => void }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground"><bdi>{ledger.account.code}</bdi> · {ledger.account.name}</p>
      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground">
            <tr>
              <th className="p-2 text-start font-normal">{t("accounting.common.date", "Date")}</th>
              <th className="p-2 text-start font-normal">{t("accounting.ledger.col.entry", "Entry")}</th>
              <th className="p-2 text-start font-normal">{t("accounting.ledger.col.detail", "Detail")}</th>
              <th className="p-2 text-start font-normal">{t("accounting.common.branch", "Branch")}</th>
              <th className="p-2 text-end font-normal">{t("accounting.common.debit", "Debit")}</th>
              <th className="p-2 text-end font-normal">{t("accounting.common.credit", "Credit")}</th>
              <th className="p-2 text-end font-normal">{t("accounting.common.balance", "Balance")}</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            <tr className="border-t" data-testid="ledger-opening">
              <td className="p-2">{fmtDate(ledger.from)}</td>
              <td className="p-2" colSpan={5}>{t("accounting.common.opening", "Opening balance")}</td>
              <td className="p-2 text-end">{fmtMoney(ledger.opening_balance)}</td>
            </tr>
            {ledger.lines.map((l, i) => (
              <tr
                key={`${l.entry_id}-${i}`}
                className="cursor-pointer border-t hover:bg-muted/40"
                data-testid="ledger-line"
                tabIndex={0}
                onClick={() => onOpen(l.entry_id)}
                onKeyDown={(e) => { if (e.key === "Enter") onOpen(l.entry_id); }}
              >
                <td className="p-2">{fmtDate(l.date)}</td>
                <td className="p-2"><bdi>{l.entry_ref ?? ""}</bdi> <EntryKindPill kind={l.kind} /></td>
                <td className="p-2">{[sourceText(l, t as never), l.label ?? l.memo ?? "", l.supplier_name ?? ""].filter(Boolean).join(" · ")}</td>
                <td className="p-2">{l.branch_name ?? ""}</td>
                <td className="p-2 text-end">{l.debit ? fmtMoney(l.debit) : ""}</td>
                <td className="p-2 text-end">{l.credit ? fmtMoney(l.credit) : ""}</td>
                <td className="p-2 text-end">{fmtMoney(l.balance)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="tabular-nums font-semibold">
            <tr className="border-t-2" data-testid="ledger-totals">
              <td className="p-2" colSpan={4}>{t("accounting.ledger.totalsRow", "Period totals")}</td>
              <td className="p-2 text-end">{fmtMoney(ledger.total_debit)}</td>
              <td className="p-2 text-end">{fmtMoney(ledger.total_credit)}</td>
              <td className="p-2" />
            </tr>
            <tr data-testid="ledger-closing">
              <td className="p-2" colSpan={6}>{t("accounting.common.closing", "Closing balance")}</td>
              <td className="p-2 text-end">{fmtMoney(ledger.closing_balance)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
