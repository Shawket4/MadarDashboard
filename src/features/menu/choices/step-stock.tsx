import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Combobox, type ComboboxOption } from "@/components/app/combobox";
import { isPickable } from "@/features/inventory/archive";
import { numberOf, problemsOfField, type ChoiceDoc, type ChoiceOption, type RecipeLine, type StockEffect } from "./choice-doc";
import type { Lookups } from "./lookups";
import { ProblemList, RadioRow, StepHeading } from "./parts";
import type { StepProps } from "./step-types";

const selectCls = "h-9 rounded-md border border-input bg-transparent px-2 text-sm";

/** Ingredient choices; a saved one that is archived still names itself. */
const ingredientOptions = (lookups: Lookups, keep: (string | null | undefined)[], categoryId?: string | null): ComboboxOption[] => {
  const kept = new Set(keep.filter(Boolean) as string[]);
  return lookups.ingredients
    .filter((i) => (isPickable(i) || kept.has(i.id)) && (!categoryId || i.category_id === categoryId))
    .map((i) => ({ value: i.id, label: i.name, hint: i.unit, keywords: i.category_name }));
};

function QuantityBox({ value, onValue, label, disabled }: { value: number; onValue: (n: number) => void; label: string; disabled?: boolean }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <Input
      className="w-24"
      inputMode="decimal"
      aria-label={label}
      disabled={disabled}
      value={text ?? String(value)}
      onChange={(e) => {
        setText(e.target.value);
        const n = numberOf(e.target.value);
        if (n !== null) onValue(n);
      }}
      onBlur={() => setText(null)}
    />
  );
}

/** Ingredient lines (an option's recipe, or what one unit uses), with an optional per-size split. */
function RecipeLines({ lines, onChange, lookups, sizes, perSize, readOnly, doc, problems, path }: {
  lines: RecipeLine[];
  onChange: (lines: RecipeLine[]) => void;
  lookups: Lookups;
  sizes: string[];
  perSize: boolean;
  readOnly: boolean;
  doc: ChoiceDoc;
  problems: StepProps["problems"];
  path: string;
}) {
  const { t } = useTranslation();
  const options = ingredientOptions(lookups, lines.map((l) => l.ingredient_id));
  const set = (i: number, patch: Partial<RecipeLine>) => onChange(lines.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-2">
      {lines.map((l, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2" data-recipe-line={i}>
          <div className="w-52">
            <Combobox options={options} value={l.ingredient_id || null} onChange={(v) => set(i, { ingredient_id: v })} placeholder={t("choices.stock.ingredient")} aria-label={t("choices.stock.ingredient")} disabled={readOnly} />
          </div>
          <QuantityBox value={l.quantity} label={t("choices.stock.quantity")} disabled={readOnly} onValue={(n) => set(i, { quantity: n })} />
          <span className="text-sm text-muted-foreground">{lookups.ingredientsById.get(l.ingredient_id)?.unit ?? ""}</span>
          {perSize ? (
            <select className={selectCls} aria-label={t("choices.stock.size")} value={l.size_label ?? ""} disabled={readOnly} onChange={(e) => set(i, { size_label: e.target.value || null })}>
              <option value="">{t("choices.stock.allSizes")}</option>
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          ) : null}
          <Button type="button" variant="ghost" size="icon" disabled={readOnly} aria-label={t("choices.options.delete")} onClick={() => onChange(lines.filter((_, k) => k !== i))}>
            <Trash2 className="size-4" />
          </Button>
          <ProblemList doc={doc} problems={problemsOfField(problems, `${path}.recipe[${i}]`).concat(problemsOfField(problems, `${path}[${i}]`))} className="basis-full" />
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" disabled={readOnly} onClick={() => onChange([...lines, { ingredient_id: "", quantity: 1, size_label: null }])}>
        <Plus className="me-1 size-4" aria-hidden />
        {t("choices.stock.addLine")}
      </Button>
    </div>
  );
}

/** Step 4: what leaves stock. The paid plan's: the dialog skips this step without inventory. */
export function StepStock(props: StepProps) {
  const { t, i18n } = useTranslation();
  const { doc, update, readOnly, problems, lookups } = props;
  const [advanced, setAdvanced] = useState(false);
  const effect = doc.stock.effect;
  const sizes = useMemo(() => [...new Set(doc.used_on.flatMap((u) => u.size_labels ?? []))], [doc.used_on]);
  const perSizeOn = doc.options.some((o) => o.recipe.some((l) => l.size_label));
  const [perSizeAsked, setPerSizeAsked] = useState(false);
  const perSize = perSizeOn || perSizeAsked;
  const label = (o: { name: string; name_ar?: string | null }) => (i18n.language === "ar" && o.name_ar ? o.name_ar : o.name) || "…";
  const stockProblems = problems.filter((p) => p.step === "stock");

  const setEffect = (e: StockEffect) =>
    update((d) => ({
      ...d,
      stock: { effect: e, category_id: e === "replace" ? (d.stock.category_id ?? null) : null },
      // A pour belongs to a replace choice only.
      options: e === "replace" ? d.options : d.options.map((o) => ({ ...o, pours_ingredient_id: null })),
    }));
  const setOption = (id: string, patch: Partial<ChoiceOption>) => update((d) => ({ ...d, options: d.options.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));

  const categories = lookups.ingredientCategories.map((c) => ({ value: c.id, label: c.name }));

  if (doc.kind === "amount") {
    const lines = doc.amount?.unit_recipe ?? [];
    const unit = (i18n.language === "ar" ? doc.amount?.unit_ar || doc.amount?.unit : doc.amount?.unit)?.trim() || "";
    const uses = lines.length > 0 || effect === "recipe";
    return (
      <section className="space-y-4">
        <StepHeading>{t("choices.stock.title")}</StepHeading>
        <div role="radiogroup" className="space-y-2" aria-label={t("choices.stock.title")}>
          <RadioRow name="choice-stock" checked={!uses} disabled={readOnly} label={t("choices.stock.amountNone")} onChange={() => update((d) => ({ ...d, stock: { effect: "none" }, amount: d.amount ? { ...d.amount, unit_recipe: [] } : d.amount }))} />
          <RadioRow name="choice-stock" checked={uses} disabled={readOnly} label={t("choices.stock.amountUses", { unit: unit || "…" })} onChange={() => update((d) => ({ ...d, stock: { effect: "recipe" } }))}>
            {uses ? (
              <div className="mt-3">
                <RecipeLines lines={lines} lookups={lookups} sizes={[]} perSize={false} readOnly={readOnly} doc={doc} problems={problems} path="amount.unit_recipe" onChange={(l) => update((d) => ({ ...d, amount: d.amount ? { ...d.amount, unit_recipe: l } : d.amount }))} />
              </div>
            ) : null}
          </RadioRow>
        </div>
        <ProblemList doc={doc} problems={stockProblems.filter((p) => p.field === "stock" || p.field.startsWith("stock."))} />
      </section>
    );
  }

  const poursOf = (o: ChoiceOption) => ingredientOptions(lookups, [o.pours_ingredient_id], doc.stock.category_id);

  return (
    <section className="space-y-4">
      <StepHeading>{t("choices.stock.title")}</StepHeading>
      <div role="radiogroup" className="space-y-2" aria-label={t("choices.stock.title")}>
        <RadioRow name="choice-stock" checked={effect === "none"} disabled={readOnly} label={t("choices.stock.none")} onChange={() => setEffect("none")} />
        <RadioRow name="choice-stock" checked={effect === "recipe"} disabled={readOnly} label={t("choices.stock.recipe")} onChange={() => setEffect("recipe")}>
          {effect === "recipe" ? (
            <div className="mt-3 space-y-4">
              {doc.options.map((o, i) => (
                <div key={o.id} className="space-y-2">
                  <p className="text-sm font-medium">
                    {label(o)} <span className="text-muted-foreground">{t("choices.stock.uses")}</span>
                  </p>
                  <RecipeLines lines={o.recipe} lookups={lookups} sizes={sizes} perSize={perSize} readOnly={readOnly} doc={doc} problems={problems} path={`options[${i}]`} onChange={(l) => setOption(o.id, { recipe: l })} />
                </div>
              ))}
              {sizes.length > 0 ? (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={perSize} disabled={readOnly || perSizeOn} onChange={(e) => setPerSizeAsked(e.target.checked)} />
                  {t("choices.stock.perSize")}
                </label>
              ) : null}
            </div>
          ) : null}
        </RadioRow>
        <RadioRow name="choice-stock" checked={effect === "replace"} disabled={readOnly} label={t("choices.stock.replace")} onChange={() => setEffect("replace")}>
          {effect === "replace" ? (
            <div className="mt-3 space-y-3">
              <div className="w-60">
                <Combobox options={categories} value={doc.stock.category_id ?? null} onChange={(v) => update((d) => ({ ...d, stock: { effect: "replace", category_id: v }, options: d.options.map((o) => ({ ...o, pours_ingredient_id: null })) }))} placeholder={t("choices.stock.category")} aria-label={t("choices.stock.category")} disabled={readOnly} />
              </div>
              <ProblemList doc={doc} problems={problemsOfField(problems, "stock.category_id").concat(problems.filter((p) => p.field === "stock"))} />
              {doc.stock.category_id
                ? doc.options.map((o, i) => (
                    <div key={o.id} className="flex flex-wrap items-center gap-2" data-pour-row={i}>
                      <span className="min-w-28 text-sm">{label(o)}</span>
                      <span className="text-sm text-muted-foreground">{t("choices.stock.pours")}</span>
                      <div className="w-56">
                        <Combobox options={poursOf(o)} value={o.pours_ingredient_id ?? null} onChange={(v) => setOption(o.id, { pours_ingredient_id: v })} placeholder={t("choices.stock.ingredient")} aria-label={`${label(o)} ${t("choices.stock.pours")}`} disabled={readOnly} />
                      </div>
                      <ProblemList doc={doc} problems={problemsOfField(problems, `options[${i}].pours_ingredient_id`)} className="basis-full" />
                    </div>
                  ))
                : null}
            </div>
          ) : null}
        </RadioRow>
      </div>

      <Collapsible open={advanced} onOpenChange={setAdvanced}>
        <CollapsibleTrigger className="flex items-center gap-1 text-sm font-medium">
          <ChevronRight className={`size-4 transition-transform rtl:rotate-180 ${advanced ? "rotate-90 rtl:rotate-90" : ""}`} aria-hidden />
          {t("choices.stock.advanced")}
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3 space-y-2">
          <p className="text-sm font-medium">{t("choices.stock.takesOut")}</p>
          <p className="text-sm text-muted-foreground">{t("choices.stock.takesOutHint")}</p>
          {doc.options.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center gap-2">
              <span className="min-w-28 text-sm">{label(o)}</span>
              <div className="w-56">
                <Combobox options={ingredientOptions(lookups, [o.takes_out_ingredient_id])} value={o.takes_out_ingredient_id ?? null} onChange={(v) => setOption(o.id, { takes_out_ingredient_id: v })} placeholder={t("choices.stock.ingredient")} aria-label={`${label(o)} ${t("choices.stock.takesOut")}`} disabled={readOnly} />
              </div>
              {o.takes_out_ingredient_id ? (
                <Button type="button" variant="ghost" size="sm" disabled={readOnly} onClick={() => setOption(o.id, { takes_out_ingredient_id: null })}>
                  {t("choices.usedOn.reset")}
                </Button>
              ) : null}
            </div>
          ))}
        </CollapsibleContent>
      </Collapsible>

      <ProblemList doc={doc} problems={stockProblems.filter((p) => ["stock_no_ingredients", "doubles_up", "drink_has_no_target", "stock_replace_on_amount"].includes(p.code))} />
    </section>
  );
}
