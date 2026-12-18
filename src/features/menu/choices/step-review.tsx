import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { fmtMoney } from "@/lib/format";
import { amountText, presetOf, type ChoiceDoc, type ChoicePreview, type Problem, type RailStep } from "./choice-doc";
import type { Lookups } from "./lookups";
import { ProblemList, StepHeading } from "./parts";
import { PreviewPane } from "./preview-pane";

/** Step 6: one sentence per step with Edit, the sheets, and the warnings. */
export function StepReview({ doc, problems, preview, previewLoading, previewFailed, lookups, onEdit, steps }: {
  doc: ChoiceDoc;
  problems: Problem[];
  preview: ChoicePreview | null;
  previewLoading: boolean;
  previewFailed: boolean;
  lookups: Lookups;
  onEdit: (step: RailStep) => void;
  steps: RailStep[];
}) {
  const { t, i18n } = useTranslation();
  const ar = i18n.language === "ar";
  const nm = (o: { name: string; name_ar?: string | null }) => (ar && o.name_ar ? o.name_ar : o.name) || "…";
  const pick = (() => {
    const p = presetOf(doc.pick);
    const min = doc.pick?.min ?? 0;
    const max = doc.pick?.max ?? 0;
    return p === "exactly_one" ? t("choices.review.pickExactlyOne") : p === "one_at_most" ? t("choices.review.pickOneAtMost") : p === "any" ? t("choices.review.pickAny") : doc.pick?.max == null ? t("choices.review.pickAtLeast", { min }) : t("choices.review.pickBetween", { min, max });
  })();
  const categoryName = lookups.ingredientCategories.find((c) => c.id === doc.stock.category_id)?.name ?? "";
  const a = doc.amount;
  const unit = (ar ? a?.unit_ar || a?.unit : a?.unit)?.trim() ?? "";

  const rows: { step: RailStep; title: string; text: string }[] = [
    { step: "kind", title: t("choices.steps.kind"), text: `${nm(doc)} — ${doc.kind === "list" ? t("choices.review.kindList") : t("choices.review.kindAmount")}.` },
    doc.kind === "list"
      ? { step: "options", title: t("choices.steps.options"), text: `${pick}. ${doc.options.filter((o) => o.is_active).map(nm).join(" · ")}` }
      : { step: "amount", title: t("choices.steps.amount"), text: a ? t("choices.review.amountRange", { min: amountText(a.min), max: amountText(a.max), unit, start: amountText(a.start) }) : "" },
    {
      step: "prices",
      title: t("choices.steps.prices"),
      text:
        doc.kind === "list"
          ? `${doc.options.filter((o) => o.price > 0).map((o) => `${nm(o)} +${fmtMoney(o.price)}`).join(" · ") || fmtMoney(0)}. ${t("choices.review.pricesCount", { count: doc.prices.length })}`
          : `${fmtMoney(a?.price_per_unit ?? 0)} / ${unit || "…"}`,
    },
    {
      step: "stock",
      title: t("choices.steps.stock"),
      text: doc.stock.effect === "none" ? t("choices.review.stockNone") : doc.stock.effect === "recipe" ? t("choices.review.stockRecipe") : t("choices.review.stockReplace", { category: categoryName }),
    },
    { step: "used_on", title: t("choices.steps.usedOn"), text: t("choices.review.usedOnCount", { count: doc.used_on.length }) },
  ];

  return (
    <section className="space-y-4">
      <StepHeading>{t("choices.review.title")}</StepHeading>
      <ul className="divide-y rounded-md border">
        {rows
          .filter((r) => steps.includes(r.step))
          .map((r) => (
            <li key={r.step} className="flex items-start justify-between gap-3 p-3 text-sm" data-review-row={r.step}>
              <div>
                <p className="font-medium">{r.title}</p>
                <p className="text-muted-foreground">{r.text}</p>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(r.step)} aria-label={`${t("choices.actions.editStep")} ${r.title}`}>
                {t("choices.actions.editStep")}
              </Button>
            </li>
          ))}
      </ul>
      <ProblemList doc={doc} problems={problems} />
      {preview ? (
        <>
          <PreviewPane preview={preview} loading={previewLoading} failed={previewFailed} />
          {preview.stock_sample.length > 0 ? (
            <div className="rounded-md border bg-card p-3 text-sm" data-sheet="stock">
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("choices.review.stockLine")}</p>
              <ul>
                {preview.stock_sample.map((s, i) => (
                  <li key={i}>
                    {amountText(s.quantity)} {s.unit} {s.ingredient_name}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
