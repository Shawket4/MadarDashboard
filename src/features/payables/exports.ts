/**
 * What payables writes through the ONE export pipeline (`lib/excel` `exportFile`:
 * Excel, PDF with the Arabic font, or CSV, as the Export panel chose). Nothing
 * here writes a file of its own.
 */
import type { ExcelColumn, ExcelConfig, ExcelSheet } from "@/lib/excel";
import { toPrintDoc } from "@/lib/excel";
import { renderPdf } from "@/data/api/generated/api";
import type { LedgerRow, StatementLine, SupplierStatement } from "@/data/api/generated/models";
import { downloadBlob } from "@/lib/download";
import { fmtDate, fmtMoney } from "@/lib/format";

type T = (key: string, fallback: string, opts?: Record<string, unknown>) => string;
type Row = Record<string, unknown>;

/** "BL-124 · Bill · invoice 5610": what the Document column says. */
export function documentText(l: StatementLine, t: T): string {
  const parts = [l.ref, t(`payables.kind.${l.kind}`, l.kind)];
  if (l.supplier_number) parts.push(t("payables.statement.supplierInvoice", "invoice {{number}}", { number: l.supplier_number }));
  if (l.reverses_ref) parts.push(t("payables.statement.reversalOf", "reverses {{ref}}", { ref: l.reverses_ref }));
  if (l.return_ref) parts.push(t("payables.statement.fromReturn", "return {{ref}}", { ref: l.return_ref }));
  if (l.method) parts.push(t(`payables.method.${l.method}`, l.method));
  return parts.join(" · ");
}

/** The statement as one sheet: opening row, every line, then the totals row. */
export function statementConfig(s: SupplierStatement, t: T, logoUrl?: string): ExcelConfig {
  const columns: ExcelColumn<Row>[] = [
    { header: t("payables.col.date", "Date"), accessor: (r) => r.date as string, type: "text", width: 14 },
    { header: t("payables.col.document", "Document"), accessor: (r) => r.doc as string, type: "text", width: 36 },
    { header: t("payables.col.deliveredTo", "Delivered to"), accessor: (r) => r.place as string, type: "text", width: 22 },
    { header: `${t("payables.col.debit", "Debit")} (${t("payables.col.debitHint", "we owe less")})`, accessor: (r) => r.debit as number | null, type: "money", width: 16 },
    { header: `${t("payables.col.credit", "Credit")} (${t("payables.col.creditHint", "we owe more")})`, accessor: (r) => r.credit as number | null, type: "money", width: 16 },
    { header: t("payables.col.balance", "Balance"), accessor: (r) => r.balance as number | null, type: "money", width: 16 },
  ];
  const rows: Row[] = [
    { date: fmtDate(s.from), doc: t("payables.statement.openingRow", "Opening balance"), place: "", debit: null, credit: null, balance: s.opening_balance },
    ...s.lines.map((l) => ({
      date: fmtDate(l.date), doc: documentText(l, t), place: l.delivered_to.join(", "),
      debit: l.debit || null, credit: l.credit || null, balance: l.balance,
    })),
    { date: "", doc: t("payables.statement.totalsRow", "Totals and closing balance"), place: "", debit: s.total_debit, credit: s.total_credit, balance: s.closing_balance },
  ];
  const sheet: ExcelSheet<Row> = {
    name: t("payables.tabs.statement", "Statement"),
    title: `${t("payables.statement.title", "Supplier statement")}: ${s.supplier_name}`,
    subtitle: [s.supplier_tax_id ? `${t("payables.statement.taxId", "Tax registration number")}: ${s.supplier_tax_id}` : "", `${fmtDate(s.from)} – ${fmtDate(s.to)}`].filter(Boolean).join(" · "),
    columns,
    rows,
  };
  return { filename: `Madar-Statement-${s.supplier_name}`, logoUrl, sheets: [sheet as unknown as ExcelSheet<Record<string, unknown>>] };
}

/** The accountant's ledger: one row per posting, the same columns the server names. */
export function ledgerConfig(rows: LedgerRow[], t: T, logoUrl?: string): ExcelConfig {
  const columns: ExcelColumn<LedgerRow>[] = [
    { header: t("payables.col.date", "Date"), accessor: (r) => r.date, type: "date", width: 14 },
    { header: t("payables.col.supplier", "Supplier"), accessor: (r) => r.supplier_name, type: "text", width: 24 },
    { header: t("payables.statement.taxId", "Tax registration number"), accessor: (r) => r.supplier_tax_id ?? "", type: "text", width: 20 },
    { header: "Category", accessor: (r) => r.category, type: "text", width: 18 },
    { header: t("payables.col.ref", "Ref"), accessor: (r) => r.ref, type: "text", width: 12 },
    { header: t("payables.col.invoice", "Invoice"), accessor: (r) => r.supplier_number ?? "", type: "text", width: 14 },
    { header: t("payables.col.place", "Place"), accessor: (r) => r.branch_name ?? "", type: "text", width: 18 },
    { header: t("payables.col.method", "Method"), accessor: (r) => (r.method ? t(`payables.method.${r.method}`, r.method) : ""), type: "text", width: 18 },
    { header: t("payables.field.subtotal", "Total before VAT"), accessor: (r) => r.subtotal, type: "money", width: 16 },
    { header: t("payables.field.vat", "VAT"), accessor: (r) => r.vat, type: "money", width: 14 },
    { header: t("payables.col.debit", "Debit"), accessor: (r) => r.debit, type: "money", width: 16 },
    { header: t("payables.col.credit", "Credit"), accessor: (r) => r.credit, type: "money", width: 16 },
    { header: t("payables.field.note", "Note"), accessor: (r) => r.note ?? "", type: "text", width: 28 },
  ];
  return {
    filename: "Madar-Payables-Ledger",
    logoUrl,
    sheets: [{ name: t("payables.action.exportLedger", "Ledger export for the accountant"), title: t("payables.action.exportLedger", "Ledger export for the accountant"), columns, rows } as unknown as ExcelSheet<Record<string, unknown>>],
  };
}

/**
 * "Send to supplier": the statement as a PDF (Arabic font, from the server's printer),
 * handed to the device's share sheet where there is one, saved as a file where not.
 */
export async function shareStatementPdf(config: ExcelConfig): Promise<"shared" | "saved"> {
  const doc = toPrintDoc(config);
  const bytes = await renderPdf(doc);
  const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
  const file = new File([blob], `${doc.filename}.pdf`, { type: "application/pdf" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (typeof nav.share === "function" && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: doc.filename });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "shared";
    }
  }
  downloadBlob(blob, file.name);
  return "saved";
}

export const moneyOrDash = (n: number | null | undefined) => (n ? fmtMoney(n) : "");
