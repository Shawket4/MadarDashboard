/**
 * What accounting writes through the ONE export pipeline (`lib/excel` `exportFile`:
 * Excel, PDF with the Arabic font, or CSV, as the Export panel chose). The rows are
 * the server's (`export/journal`, `export/general-ledger`, the reports); nothing here
 * adds a figure up or writes a file of its own. Money is piastres.
 */
import type {
  BalanceSheet, JournalExportRow, LedgerExportRow, ProfitLoss, TrialBalance, VatSummary,
} from "@/data/api/generated/models";
import type { ExcelColumn, ExcelConfig, ExcelSheet } from "@/lib/excel";
import { fmtDate } from "@/lib/format";
import { ACCOUNT_TYPE_ORDER, EN } from "./lib";
import { PL_ORDER } from "./statements/pl-lib";

export type T = (key: string, fallback: string, opts?: Record<string, unknown>) => string;
type Row = Record<string, unknown>;

const asSheet = <R,>(s: ExcelSheet<R>) => s as unknown as ExcelSheet<Record<string, unknown>>;
const span = (from: string, to: string) => `${fmtDate(from)} – ${fmtDate(to)}`;

export function journalConfig(rows: JournalExportRow[], range: { from: string; to: string }, t: T, logoUrl?: string): ExcelConfig {
  const columns: ExcelColumn<JournalExportRow>[] = [
    { header: t("accounting.common.date", "Date"), accessor: (r) => r.date, type: "date", width: 14 },
    { header: t("accounting.journal.col.ref", "Entry"), accessor: (r) => r.entry_ref ?? "", type: "text", width: 12 },
    { header: t("accounting.journal.col.kind", "Kind"), accessor: (r) => t(`accounting.entryKinds.${r.kind}`, r.kind), type: "text", width: 14 },
    { header: t("accounting.common.source", "Source"), accessor: (r) => (r.source_type ? t(`accounting.sourceTypes.${r.source_type}`, r.source_type) : ""), type: "text", width: 18 },
    { header: t("accounting.common.reference", "Reference"), accessor: (r) => r.source_ref ?? "", type: "text", width: 18 },
    { header: t("accounting.common.memo", "Memo"), accessor: (r) => r.memo ?? "", type: "text", width: 28 },
    { header: t("accounting.common.code", "Code"), accessor: (r) => r.account_code, type: "text", width: 10 },
    { header: t("accounting.common.account", "Account"), accessor: (r) => r.account_name, type: "text", width: 26 },
    { header: t("accounting.common.branch", "Branch"), accessor: (r) => r.branch_name ?? "", type: "text", width: 18 },
    { header: t("accounting.common.supplier", "Supplier"), accessor: (r) => r.supplier_name ?? "", type: "text", width: 20 },
    { header: t("accounting.journal.col.label", "Label"), accessor: (r) => r.label ?? "", type: "text", width: 22 },
    { header: t("accounting.common.debit", "Debit"), accessor: (r) => r.debit, type: "money", total: true, width: 16 },
    { header: t("accounting.common.credit", "Credit"), accessor: (r) => r.credit, type: "money", total: true, width: 16 },
  ];
  const title = t("accounting.journal.title", "Journal");
  return {
    filename: "Madar-Journal",
    logoUrl,
    sheets: [asSheet({ name: title, title, subtitle: span(range.from, range.to), columns, rows, totals: true })],
  };
}

export function ledgerConfig(rows: LedgerExportRow[], range: { from: string; to: string }, t: T, logoUrl?: string): ExcelConfig {
  const columns: ExcelColumn<LedgerExportRow>[] = [
    { header: t("accounting.common.code", "Code"), accessor: (r) => r.account_code, type: "text", width: 10 },
    { header: t("accounting.common.account", "Account"), accessor: (r) => r.account_name, type: "text", width: 26 },
    { header: t("accounting.common.date", "Date"), accessor: (r) => r.date, type: "date", width: 14 },
    { header: t("accounting.journal.col.ref", "Entry"), accessor: (r) => r.entry_ref ?? "", type: "text", width: 12 },
    { header: t("accounting.common.reference", "Reference"), accessor: (r) => r.source_ref ?? "", type: "text", width: 18 },
    { header: t("accounting.journal.col.label", "Label"), accessor: (r) => r.label ?? "", type: "text", width: 22 },
    { header: t("accounting.common.branch", "Branch"), accessor: (r) => r.branch_name ?? "", type: "text", width: 18 },
    { header: t("accounting.common.supplier", "Supplier"), accessor: (r) => r.supplier_name ?? "", type: "text", width: 20 },
    { header: t("accounting.common.debit", "Debit"), accessor: (r) => r.debit, type: "money", width: 16 },
    { header: t("accounting.common.credit", "Credit"), accessor: (r) => r.credit, type: "money", width: 16 },
    { header: t("accounting.common.balance", "Balance"), accessor: (r) => r.balance, type: "money", width: 16 },
  ];
  const title = t("accounting.ledger.title", "General ledger");
  return { filename: "Madar-General-Ledger", logoUrl, sheets: [asSheet({ name: title, title, subtitle: span(range.from, range.to), columns, rows })] };
}

const moneyCol = (header: string, key: string): ExcelColumn<Row> => ({ header, accessor: (r) => r[key] as number | null, type: "money", width: 16 });
const textCol = (header: string, key: string, width: number): ExcelColumn<Row> => ({ header, accessor: (r) => (r[key] as string) ?? "", type: "text", width });

export function trialBalanceConfig(tb: TrialBalance, t: T, logoUrl?: string): ExcelConfig {
  const columns: ExcelColumn<Row>[] = [
    textCol(t("accounting.common.code", "Code"), "code", 10),
    textCol(t("accounting.common.account", "Account"), "name", 28),
    moneyCol(`${t("accounting.statements.opening", "Opening")} · ${t("accounting.common.debit", "Debit")}`, "od"),
    moneyCol(`${t("accounting.statements.opening", "Opening")} · ${t("accounting.common.credit", "Credit")}`, "oc"),
    moneyCol(`${t("accounting.statements.period", "Period")} · ${t("accounting.common.debit", "Debit")}`, "pd"),
    moneyCol(`${t("accounting.statements.period", "Period")} · ${t("accounting.common.credit", "Credit")}`, "pc"),
    moneyCol(`${t("accounting.common.closing", "Closing balance")} · ${t("accounting.common.debit", "Debit")}`, "cd"),
    moneyCol(`${t("accounting.common.closing", "Closing balance")} · ${t("accounting.common.credit", "Credit")}`, "cc"),
  ];
  const rows: Row[] = [
    ...[...tb.rows].sort((a, b) => ACCOUNT_TYPE_ORDER.indexOf(a.type as never) - ACCOUNT_TYPE_ORDER.indexOf(b.type as never)).map((r) => ({
      code: r.code, name: r.name, od: r.opening_debit, oc: r.opening_credit, pd: r.period_debit, pc: r.period_credit, cd: r.closing_debit, cc: r.closing_credit,
    })),
    {
      code: "", name: t("accounting.common.total", "Total"), od: tb.totals.opening_debit, oc: tb.totals.opening_credit,
      pd: tb.totals.period_debit, pc: tb.totals.period_credit, cd: tb.totals.closing_debit, cc: tb.totals.closing_credit,
    },
  ];
  const title = t("accounting.statements.tabs.trial", "Trial balance");
  return { filename: "Madar-Trial-Balance", logoUrl, sheets: [asSheet({ name: title, title, subtitle: span(tb.from, tb.to), columns, rows })] };
}

export function profitLossConfig(pl: ProfitLoss, t: T, logoUrl?: string): ExcelConfig {
  const compare = pl.compare_from != null;
  const columns: ExcelColumn<Row>[] = [
    textCol(t("accounting.statements.section", "Section"), "section", 24),
    textCol(t("accounting.common.code", "Code"), "code", 10),
    textCol(t("accounting.common.account", "Account"), "name", 28),
    moneyCol(t("accounting.statements.amount", "Amount"), "amount"),
    ...(compare ? [moneyCol(t("accounting.statements.compare", "Comparison"), "compare")] : []),
  ];
  const rows: Row[] = [];
  const total = (label: string, amount: number, cmp?: number | null) => rows.push({ section: label, code: "", name: "", amount, compare: cmp ?? null });
  const sections = new Map(pl.sections.map((s) => [s.key, s]));
  for (const item of PL_ORDER) {
    if (item.kind === "section") {
      const s = sections.get(item.key);
      if (!s) continue;
      const label = t(`accounting.pl.sections.${s.key}`, EN.plSections[s.key]);
      for (const r of s.rows) rows.push({ section: label, code: r.code, name: r.name, amount: r.amount, compare: r.compare_amount ?? null });
      total(`${t("accounting.common.total", "Total")} · ${label}`, s.total, s.compare_total);
    } else {
      total(t(`accounting.pl.totals.${item.key}`, EN.plTotals[item.key]), pl[item.key], pl[`compare_${item.key}` as "compare_net_profit"]);
    }
  }
  const title = t("accounting.statements.tabs.pl", "Profit and loss");
  return {
    filename: "Madar-Profit-Loss", logoUrl,
    sheets: [asSheet({ name: title, title, subtitle: [span(pl.from, pl.to), compare && pl.compare_from && pl.compare_to ? span(pl.compare_from, pl.compare_to) : ""].filter(Boolean).join(" · "), columns, rows })],
  };
}

export function balanceSheetConfig(bs: BalanceSheet, t: T, logoUrl?: string): ExcelConfig {
  const columns: ExcelColumn<Row>[] = [
    textCol(t("accounting.statements.section", "Section"), "section", 24),
    textCol(t("accounting.common.code", "Code"), "code", 10),
    textCol(t("accounting.common.account", "Account"), "name", 32),
    moneyCol(t("accounting.statements.amount", "Amount"), "amount"),
  ];
  const rows: Row[] = [];
  const group = (key: string, fb: string, list: BalanceSheet["assets"], total: number) => {
    const label = t(`accounting.bs.${key}`, fb);
    for (const r of list) rows.push({ section: label, code: r.code ?? "", name: r.name, amount: r.amount });
    rows.push({ section: `${t("accounting.common.total", "Total")} · ${label}`, code: "", name: "", amount: total });
  };
  group("assets", "Assets", bs.assets, bs.total_assets);
  group("liabilities", "Liabilities", bs.liabilities, bs.total_liabilities);
  const eq = t("accounting.bs.equity", "Equity");
  for (const r of bs.equity) rows.push({ section: eq, code: r.code ?? "", name: r.name, amount: r.amount });
  rows.push({ section: eq, code: "", name: t("accounting.bs.currentYearEarnings", "Current year earnings"), amount: bs.current_year_earnings });
  rows.push({ section: eq, code: "", name: t("accounting.bs.priorYearsEarnings", "Prior years' earnings"), amount: bs.prior_years_earnings });
  rows.push({ section: `${t("accounting.common.total", "Total")} · ${eq}`, code: "", name: "", amount: bs.total_equity });
  rows.push({ section: t("accounting.bs.totalLiabilitiesAndEquity", "Total liabilities and equity"), code: "", name: "", amount: bs.total_liabilities_and_equity });
  const title = t("accounting.statements.tabs.bs", "Balance sheet");
  return {
    filename: "Madar-Balance-Sheet", logoUrl,
    sheets: [asSheet({ name: title, title, subtitle: t("accounting.bs.asOf", "As of {{date}}", { date: fmtDate(bs.as_of) }), columns, rows })],
  };
}

export function vatConfig(v: VatSummary, t: T, logoUrl?: string): ExcelConfig {
  const columns: ExcelColumn<Row>[] = [
    textCol(t("accounting.vat.month", "Month"), "month", 16),
    moneyCol(t("accounting.vat.output", "VAT output"), "output"),
    moneyCol(t("accounting.vat.input", "VAT input"), "input"),
    moneyCol(t("accounting.vat.netDue", "Net due"), "net"),
  ];
  const rows: Row[] = [
    ...v.months.map((m) => ({ month: m.month, output: m.output_vat, input: m.input_vat, net: m.net_due })),
    { month: t("accounting.common.total", "Total"), output: v.output_vat, input: v.input_vat, net: v.net_due },
  ];
  const title = t("accounting.statements.tabs.vat", "VAT");
  return { filename: "Madar-VAT", logoUrl, sheets: [asSheet({ name: title, title, subtitle: span(v.from, v.to), columns, rows })] };
}
