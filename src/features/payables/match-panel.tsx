/**
 * The three-way match of a bill: Ordered / Received / Billed, row by row
 * (quantity, price per unit, line total), then the sentences. Warnings are
 * advisory unless the organisation switched on "a bill with a warning needs an
 * approver" (Settings > Purchasing).
 */
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

import type { DocMatch } from "@/data/api/generated/models";
import { fmtMoney, fmtNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { lineSentences, warningSentence, type Sentence } from "./lib";

export function SentenceLine({ s }: { s: Sentence }) {
  const { t } = useTranslation();
  const Icon = s.tone === "warn" ? AlertTriangle : CheckCircle2;
  return (
    <p className={cn("flex items-start gap-2 text-sm", s.tone === "warn" ? "text-[color-mix(in_oklch,var(--color-warning)_55%,var(--color-foreground))]" : "text-muted-foreground")}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{t(s.key, s.fallback, s.params)}</span>
    </p>
  );
}

export function MatchPanel({ match, supplierName, supplierNumber }: { match: DocMatch; supplierName: string; supplierNumber?: string | null }) {
  const { t } = useTranslation();
  if (match.lines.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("payables.match.noPoLines", "No purchase order lines on this bill, so there is nothing to match.")}</p>;
  }
  const docSentences = match.warnings.map((w) => {
    const s = warningSentence(w, supplierName);
    return w.kind === "duplicate_number" ? { ...s, params: { ...s.params, number: supplierNumber ?? "" } } : s;
  });
  return (
    <section className="space-y-4" aria-label={t("payables.match.title", "Three-way match")} data-testid="match-panel">
      {match.lines.map((l) => (
        <div key={l.doc_line_id} className="space-y-2 rounded-xl border p-3">
          <p className="font-medium">{l.item_name}</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground">
                <th className="text-start font-normal" />
                <th className="text-end font-normal">{t("payables.match.ordered", "Ordered")}</th>
                <th className="text-end font-normal">{t("payables.match.received", "Received")}</th>
                <th className="text-end font-normal">{t("payables.match.billed", "Billed")}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              <tr>
                <th scope="row" className="text-start font-normal text-muted-foreground">{t("payables.match.quantity", "Quantity")}</th>
                <td className="text-end">{fmtNumber(l.ordered_qty)}</td>
                <td className="text-end">{fmtNumber(l.received_qty)}</td>
                <td className="text-end">{fmtNumber(l.billed_qty)}</td>
              </tr>
              <tr>
                <th scope="row" className="text-start font-normal text-muted-foreground">{t("payables.match.pricePer", "Price per {{unit}}", { unit: l.purchase_unit })}</th>
                <td className="text-end">{fmtMoney(l.po_unit_price, { maxFractionDigits: 6 })}</td>
                <td className="text-end">{l.receipt_unit_price == null ? "—" : fmtMoney(l.receipt_unit_price, { maxFractionDigits: 6 })}</td>
                <td className="text-end">{fmtMoney(l.bill_unit_price, { maxFractionDigits: 6 })}</td>
              </tr>
              <tr>
                <th scope="row" className="text-start font-normal text-muted-foreground">{t("payables.match.lineTotal", "Line total")}</th>
                <td className="text-end">{fmtMoney(l.po_line_total)}</td>
                <td className="text-end">{l.receipt_line_total == null ? "—" : fmtMoney(l.receipt_line_total)}</td>
                <td className="text-end font-medium">{fmtMoney(l.bill_line_total)}</td>
              </tr>
            </tbody>
          </table>
          <div className="space-y-1">
            {lineSentences(l, supplierName).map((s, i) => <SentenceLine key={i} s={s} />)}
          </div>
        </div>
      ))}
      {docSentences.length > 0 ? <div className="space-y-1">{docSentences.map((s, i) => <SentenceLine key={i} s={s} />)}</div> : null}
      {match.blocks_posting ? (
        <p className="text-sm font-medium">{t("payables.match.needsApproval", "This bill has warnings. Posting it needs an approver.")}</p>
      ) : match.lines.some((l) => l.warnings.length) || match.warnings.length ? (
        <p className="text-xs text-muted-foreground">{t("payables.match.advisory", "Warnings never block unless you switch on \"a bill with a warning needs an approver\".")}</p>
      ) : null}
    </section>
  );
}
