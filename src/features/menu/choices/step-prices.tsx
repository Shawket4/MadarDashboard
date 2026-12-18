import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { fmtMoney } from "@/lib/format";
import { CHANNELS, amountText, costOfUnits, piastresToText, problemsOfField, textToPiastres, type Channel, type OptionPrice } from "./choice-doc";
import { Note, ProblemList, StepHeading } from "./parts";
import type { StepProps } from "./step-types";

/** An EGP box: keeps the typed text, reports piastres when it is a price. */
export function PriceBox({ cents, onCents, label, disabled, invalid, className }: { cents: number | null | undefined; onCents: (p: number) => void; label: string; disabled?: boolean; invalid?: boolean; className?: string }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <Input
      className={className ?? "w-28"}
      inputMode="decimal"
      aria-label={label}
      aria-invalid={invalid}
      disabled={disabled}
      value={text ?? piastresToText(cents)}
      onChange={(e) => {
        setText(e.target.value);
        const p = textToPiastres(e.target.value);
        if (p !== null) onCents(p);
      }}
      onBlur={() => setText(null)}
    />
  );
}

const selectCls = "h-9 rounded-md border border-input bg-transparent px-2 text-sm";

/** Step 3: one price per option (or per unit), and the branch / channel prices. */
export function StepPrices({ doc, update, readOnly, problems, lookups }: StepProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const label = (o: { name: string; name_ar?: string | null }) => (i18n.language === "ar" && o.name_ar ? o.name_ar : o.name) || "…";
  const categoryName = lookups.ingredientCategories.find((c) => c.id === doc.stock.category_id)?.name ?? t("choices.stock.category");
  const a = doc.amount;
  const unit = (i18n.language === "ar" ? a?.unit_ar || a?.unit : a?.unit)?.trim() ?? "";

  const setPrice = (id: string, price: number) => update((d) => ({ ...d, options: d.options.map((o) => (o.id === id ? { ...o, price } : o)) }));
  const setOverride = (i: number, patch: Partial<OptionPrice>) => update((d) => ({ ...d, prices: d.prices.map((p, k) => (k === i ? { ...p, ...patch } : p)) }));

  return (
    <section className="space-y-5">
      <StepHeading>{t("choices.prices.title")}</StepHeading>

      {doc.kind === "list" ? (
        <>
          <ul className="space-y-2">
            {doc.options.map((o, i) => (
              <li key={o.id} className="flex flex-wrap items-center gap-2">
                <span className="min-w-32 flex-1 text-sm">{label(o)}</span>
                <PriceBox cents={o.price} label={`${label(o)} ${t("choices.prices.price")}`} disabled={readOnly} invalid={problemsOfField(problems, `options[${i}].price`).length > 0} onCents={(p) => setPrice(o.id, p)} />
                <span className="text-sm text-muted-foreground">{t("choices.prices.currency")}</span>
                <ProblemList doc={doc} problems={problemsOfField(problems, `options[${i}].price`)} className="basis-full" />
              </li>
            ))}
          </ul>
          {doc.stock.effect === "replace" ? <Note>{t("choices.prices.replaceNote", { category: categoryName })}</Note> : null}

          <Collapsible open={open} onOpenChange={setOpen}>
            <CollapsibleTrigger className="flex items-center gap-1 text-sm font-medium">
              <ChevronRight className={`size-4 transition-transform rtl:rotate-180 ${open ? "rotate-90 rtl:rotate-90" : ""}`} aria-hidden />
              {t("choices.prices.overrides", { count: doc.prices.length })}
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-3 space-y-2">
              {doc.prices.map((p, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2 rounded-md border p-2" data-override-row={i}>
                  <select className={selectCls} aria-label={t("choices.options.name")} value={p.option_id} disabled={readOnly} onChange={(e) => setOverride(i, { option_id: e.target.value })}>
                    {doc.options.map((o) => (
                      <option key={o.id} value={o.id}>
                        {label(o)}
                      </option>
                    ))}
                  </select>
                  <select className={selectCls} aria-label={t("choices.prices.branch")} value={p.branch_id ?? ""} disabled={readOnly} onChange={(e) => setOverride(i, { branch_id: e.target.value || null })}>
                    <option value="">{t("choices.prices.allBranches")}</option>
                    {lookups.branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <select className={selectCls} aria-label={t("choices.prices.channel")} value={p.channel ?? ""} disabled={readOnly} onChange={(e) => setOverride(i, { channel: (e.target.value || null) as Channel | null })}>
                    <option value="">{t("choices.prices.anyChannel")}</option>
                    {CHANNELS.map((c) => (
                      <option key={c} value={c}>
                        {t(`choices.prices.channels.${c}`)}
                      </option>
                    ))}
                  </select>
                  <PriceBox cents={p.price ?? doc.options.find((o) => o.id === p.option_id)?.price ?? 0} label={t("choices.prices.price")} disabled={readOnly} onCents={(c) => setOverride(i, { price: c })} />
                  <label className="flex items-center gap-1.5 text-sm">
                    <Switch checked={p.is_available !== false} disabled={readOnly} onCheckedChange={(on) => setOverride(i, { is_available: on })} aria-label={t("choices.prices.available")} />
                    {t("choices.prices.available")}
                  </label>
                  <Button type="button" variant="ghost" size="icon" disabled={readOnly} aria-label={t("choices.prices.removeOverride")} onClick={() => update((d) => ({ ...d, prices: d.prices.filter((_, k) => k !== i) }))}>
                    <Trash2 className="size-4" />
                  </Button>
                  <ProblemList doc={doc} problems={problemsOfField(problems, `prices[${i}]`)} className="basis-full" />
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={readOnly || doc.options.length === 0}
                onClick={() => update((d) => ({ ...d, prices: [...d.prices, { option_id: d.options[0].id, branch_id: null, channel: "outside", price: d.options[0].price, is_available: true }] }))}
              >
                <Plus className="me-1 size-4" aria-hidden />
                {t("choices.prices.addOverride")}
              </Button>
            </CollapsibleContent>
          </Collapsible>
        </>
      ) : a ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>{t("choices.prices.pricePerUnit", { unit: unit || "…" })}</span>
            <PriceBox cents={a.price_per_unit} label={t("choices.prices.pricePerUnit", { unit: unit || "…" })} disabled={readOnly} invalid={problemsOfField(problems, "amount.price_per_unit").length > 0} onCents={(p) => update((d) => ({ ...d, amount: d.amount ? { ...d.amount, price_per_unit: p } : d.amount }))} />
            <span className="text-muted-foreground">{t("choices.prices.currency")}</span>
          </div>
          <ProblemList doc={doc} problems={problemsOfField(problems, "amount.price_per_unit")} />
          <ul className="text-sm text-muted-foreground">
            {[...new Set([a.start, a.max])].map((n) => (
              <li key={n}>{t("choices.prices.costs", { amount: `${amountText(n)} ${unit}`.trim(), price: fmtMoney(costOfUnits(n, a.price_per_unit)) })}</li>
            ))}
          </ul>
          <Note>{t("choices.prices.roundingNote")}</Note>
        </div>
      ) : null}
    </section>
  );
}
