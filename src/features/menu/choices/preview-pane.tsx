import { useTranslation } from "react-i18next";

import { fmtMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { amountText, type ChoicePreview, type PreviewSheet } from "./choice-doc";

/** One sheet (the till's or the storefront's), as the customer or teller meets it. */
export function SheetView({ sheet, heading }: { sheet: PreviewSheet; heading: string }) {
  const { t } = useTranslation();
  const caption = t([`choices.preview.caption.${sheet.caption}`, "choices.problem.unknown"], { min: sheet.min ?? 0, max: sheet.max ?? 0 });
  return (
    <figure className="rounded-md border bg-card p-3 text-sm" data-sheet={heading}>
      <figcaption className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{heading}</figcaption>
      <p className="font-medium">
        {sheet.title}{" "}
        <span className="font-normal text-muted-foreground">
          ({sheet.required ? t("choices.preview.required") : t("choices.preview.optional")}) {caption}
        </span>
      </p>
      {sheet.dial ? (
        <p className="mt-1 tabular-nums" dir="ltr">
          {amountText(sheet.dial.min)} – {amountText(sheet.dial.max)} {sheet.dial.unit ?? ""} · {amountText(sheet.dial.step)}
        </p>
      ) : null}
      <ul className={cn("mt-2", sheet.dial ? "flex flex-wrap gap-1.5" : "space-y-1")}>
        {sheet.rows.map((r, i) => (
          <li key={r.option_id ?? i} className={cn(sheet.dial ? "rounded-full border px-2 py-0.5 text-xs" : "flex justify-between gap-3")}>
            <span>{r.label}</span>
            {r.price ? <span className="tabular-nums text-muted-foreground">+{fmtMoney(r.price)}</span> : null}
            {r.amount != null && sheet.dial ? <span className="ms-1 text-muted-foreground">{amountText(r.amount)}</span> : null}
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** The live preview: both sheets and the receipt lines from `POST /choices/preview`. */
export function PreviewPane({ preview, loading, failed, className }: { preview: ChoicePreview | null; loading: boolean; failed: boolean; className?: string }) {
  const { t } = useTranslation();
  return (
    <aside className={cn("space-y-3", className)} aria-label={t("choices.preview.title")} aria-busy={loading}>
      <h4 className="text-sm font-semibold">{t("choices.preview.title")}</h4>
      {preview ? (
        <>
          <SheetView sheet={preview.sheets.till} heading={t("choices.review.till")} />
          <SheetView sheet={preview.sheets.storefront} heading={t("choices.review.storefront")} />
          {preview.sheets.receipt_lines.length > 0 ? (
            <div className="rounded-md border bg-card p-3 text-sm" data-sheet="receipt">
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("choices.review.receiptLine")}</p>
              <ul className="space-y-0.5">
                {preview.sheets.receipt_lines.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}
      {loading ? <p className="text-xs text-muted-foreground">{t("choices.preview.loading")}</p> : null}
      {failed && !preview ? <p className="text-xs text-muted-foreground">{t("choices.preview.unavailable")}</p> : null}
    </aside>
  );
}
