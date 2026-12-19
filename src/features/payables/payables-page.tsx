/**
 * Payables: what we owe suppliers. Bills, Debit notes, Payments, Payment
 * schedule, Balances, Statement, Aging, and Payment terms. The module is off
 * until Madar support switches it on; every tab asks for its own capability.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, PlusCircle } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { ExportButton } from "@/components/app/export-button";
import { Page, PageHeader } from "@/components/app/page";
import { PageTabsList, PageTabsTrigger } from "@/components/app/page-tabs";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { listSupplierDocs } from "@/data/api/generated/api";
import type { SupplierDocFull } from "@/data/api/generated/models";
import { useAuthz } from "@/data/authz/use-authz";
import { useListFilters } from "@/data/scope/use-list-filters";
import { useScope } from "@/data/scope/use-scope";
import { Cap } from "@/generated/capabilities";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { exportFile, toastExportError, type ExcelColumn, type ExcelSheet } from "@/lib/excel";
import { AgingTab } from "./aging-tab";
import { BalancesTab } from "./balances-tab";
import { BillDialog } from "./bill-dialog";
import { BillDrawer } from "./bill-drawer";
import { BillFromOrdersDialog } from "./bill-from-orders-dialog";
import { DebitNoteDialog } from "./debit-note-dialog";
import { DocsTab } from "./docs-tab";
import { docsParams } from "./queries";
import { useLedgerExportFile } from "./ledger-export";
import { OpeningBalanceDialog } from "./opening-balance-dialog";
import { PaymentDialog } from "./payment-dialog";
import { PaymentsTab } from "./payments-tab";
import { ScheduleTab } from "./schedule-tab";
import { payablesSearch } from "./search";
import { StatementTab } from "./statement-tab";
import { TermsTab } from "./terms-tab";

type Tab = "bills" | "debitNotes" | "payments" | "schedule" | "balances" | "statement" | "aging" | "terms";

export function PayablesPage() {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const { branchId } = useScope();
  const authz = useAuthz();
  const filters = useListFilters(payablesSearch);
  const logoUrl = useExportLogo();

  const canBills = authz.can(Cap.purchasingBillsRead);
  const canPay = authz.can(Cap.purchasingPaymentsRead);
  const canStatements = authz.can(Cap.purchasingStatementsRead);
  const canCreateBill = authz.can(Cap.purchasingBillsCreate);
  const canCreatePay = authz.can(Cap.purchasingPaymentsCreate);
  const canTerms = authz.can(Cap.purchasingBillsPost);

  const allowed: Tab[] = [
    ...(canBills ? (["bills", "debitNotes"] as const) : []),
    ...(canPay ? (["payments", "schedule"] as const) : []),
    ...(canStatements ? (["balances", "statement", "aging"] as const) : []),
    ...(canBills ? (["terms"] as const) : []),
  ];
  const wanted = filters.values.tab as Tab;
  const tab: Tab = allowed.includes(wanted) ? wanted : (allowed[0] ?? "bills");
  const setTab = (v: string) => filters.set({ tab: v as Tab });

  const [openDoc, setOpenDoc] = useState<string | null>(null);
  const [billOpen, setBillOpen] = useState(false);
  const [editDoc, setEditDoc] = useState<SupplierDocFull | null>(null);
  const [fromOrders, setFromOrders] = useState(false);
  const [opening, setOpening] = useState(false);
  const [debitNote, setDebitNote] = useState<{ against: { id: string; supplier_id: string } | null; doc: SupplierDocFull | null } | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [termOpen, setTermOpen] = useState(false);

  const ledger = useLedgerExportFile({ from: filters.values.from, to: filters.values.to, supplierId: filters.values.supplier, branchId });

  const exportDocs = async (pick: { sheet?: number }) => {
    if (!orgId) return;
    const kind = tab === "debitNotes" ? "debit_note" : "bill";
    try {
      const page = await listSupplierDocs(orgId, docsParams(kind, filters.values, branchId) as never);
      type R = (typeof page.items)[number];
      const columns: ExcelColumn<R>[] = [
        { header: t("payables.col.ref", "Ref"), accessor: (r) => r.ref, type: "text", width: 12 },
        { header: t("payables.col.supplier", "Supplier"), accessor: (r) => r.supplier_name, type: "text", width: 24 },
        { header: t("payables.col.invoice", "Invoice"), accessor: (r) => r.supplier_number ?? "", type: "text", width: 14 },
        { header: t("payables.col.due", "Due"), accessor: (r) => r.due_date ?? "", type: "text", width: 14 },
        { header: t("payables.col.total", "Total"), accessor: (r) => r.total, type: "money", total: true, width: 16 },
        { header: t("payables.col.open", "Open"), accessor: (r) => r.residual, type: "money", total: true, width: 16 },
        { header: t("payables.col.status", "Status"), accessor: (r) => t(`payables.status.${r.status}`, r.status), type: "text", width: 14 },
      ];
      const title = tab === "debitNotes" ? t("payables.tabs.debitNotes", "Debit notes") : t("payables.tabs.bills", "Bills");
      await exportFile({ filename: "Madar-Payables", logoUrl, sheets: [{ name: title, title, columns, rows: page.items, totals: true } as unknown as ExcelSheet<Record<string, unknown>>] }, pick);
    } catch (e) {
      toastExportError(e);
      throw e;
    }
  };

  if (!orgId) return <Page><PageHeader title={t("payables.title", "Payables")} /><EmptyState title={t("inventory.pickOrg", "Select an organization to manage inventory")} /></Page>;

  const triggers: Record<Tab, string> = {
    bills: t("payables.tabs.bills", "Bills"),
    debitNotes: t("payables.tabs.debitNotes", "Debit notes"),
    payments: t("payables.tabs.payments", "Payments"),
    schedule: t("payables.tabs.schedule", "Payment schedule"),
    balances: t("payables.tabs.balances", "Balances"),
    statement: t("payables.tabs.statement", "Statement"),
    aging: t("payables.tabs.aging", "Aging"),
    terms: t("payables.tabs.terms", "Payment terms"),
  };

  return (
    <Page>
      <Tabs value={tab} onValueChange={setTab} className="gap-6">
        <PageHeader
          title={t("payables.title", "Payables")}
          actions={
            <>
              <ExportButton onExport={exportDocs} more={canStatements ? [ledger] : undefined} fileLabel={t("payables.tabs.bills", "Bills")} />
              {tab === "bills" && canCreateBill ? (
                <div className="inline-flex">
                  <Button className="rounded-e-none" onClick={() => { setEditDoc(null); setBillOpen(true); }}><PlusCircle className="size-4" />{t("payables.action.createBill", "Create bill")}</Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button className="rounded-s-none border-s" aria-label={t("common.moreActions", "More actions")}><ChevronDown className="size-4" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setFromOrders(true)}>{t("payables.action.billFromOrders", "Bill from orders…")}</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setOpening(true)}>{t("payables.action.openingBalance", "Opening balance")}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : null}
              {tab === "debitNotes" && canCreateBill ? <Button onClick={() => setDebitNote({ against: null, doc: null })}><PlusCircle className="size-4" />{t("payables.action.newDebitNote", "New debit note")}</Button> : null}
              {tab === "payments" && canCreatePay ? <Button onClick={() => setPayOpen(true)}><PlusCircle className="size-4" />{t("payables.action.newPayment", "New payment")}</Button> : null}
              {tab === "terms" && canTerms ? <Button onClick={() => setTermOpen(true)}><PlusCircle className="size-4" />{t("payables.action.newTerm", "New payment term")}</Button> : null}
            </>
          }
          below={
            <PageTabsList prefetch="tab">
              {allowed.map((k, i) => <PageTabsTrigger key={k} value={k} className={i === 0 ? "first:ps-0" : undefined}>{triggers[k]}</PageTabsTrigger>)}
            </PageTabsList>
          }
        />
        {canBills ? <TabsContent value="bills"><DocsTab kind="bill" onOpen={setOpenDoc} /></TabsContent> : null}
        {canBills ? <TabsContent value="debitNotes"><DocsTab kind="debit_note" onOpen={setOpenDoc} /></TabsContent> : null}
        {canPay ? <TabsContent value="payments"><PaymentsTab /></TabsContent> : null}
        {canPay ? <TabsContent value="schedule"><ScheduleTab /></TabsContent> : null}
        {canStatements ? <TabsContent value="balances"><BalancesTab /></TabsContent> : null}
        {canStatements ? <TabsContent value="statement"><StatementTab /></TabsContent> : null}
        {canStatements ? <TabsContent value="aging"><AgingTab /></TabsContent> : null}
        {canBills ? <TabsContent value="terms"><TermsTab newOpen={termOpen} onNewOpenChange={setTermOpen} /></TabsContent> : null}
      </Tabs>

      <BillDrawer
        docId={openDoc}
        onOpenChange={(o) => !o && setOpenDoc(null)}
        onEdit={(d) => { setEditDoc(d); if (d.kind === "debit_note") setDebitNote({ against: null, doc: d }); else setBillOpen(true); }}
        onDebitNote={(d) => setDebitNote({ against: { id: d.id, supplier_id: d.supplier_id }, doc: null })}
      />
      <BillDialog open={billOpen} onOpenChange={setBillOpen} kind="bill" doc={editDoc} onSaved={(d) => setOpenDoc(d.id)} />
      <DebitNoteDialog open={!!debitNote} onOpenChange={(o) => !o && setDebitNote(null)} against={debitNote?.against} doc={debitNote?.doc} onSaved={(d) => setOpenDoc(d.id)} />
      <BillFromOrdersDialog open={fromOrders} onOpenChange={setFromOrders} onCreated={(d) => setOpenDoc(d.id)} />
      <OpeningBalanceDialog open={opening} onOpenChange={setOpening} />
      <PaymentDialog open={payOpen} onOpenChange={setPayOpen} supplierId={filters.values.supplier || null} />
    </Page>
  );
}

