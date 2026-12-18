import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { amountText, decimalsOf, dialValues, emptyAmount, numberOf, problemsOfField, type AmountRule, type Level } from "./choice-doc";
import { Note, ProblemList, RadioRow, StepHeading } from "./parts";
import type { StepProps } from "./step-types";

const MOST_LEVELS = 12;

/** A number box that keeps what is typed ("1." and "" stay while typing) and reports a number when it is one. */
function NumberBox({ value, onValue, label, disabled, invalid }: { value: number; onValue: (n: number) => void; label: string; disabled?: boolean; invalid?: boolean }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <Input
      className="w-24"
      inputMode="decimal"
      aria-label={label}
      aria-invalid={invalid}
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

/** A dial-sized preview: a few values around the start, and the named levels as chips. */
function DialPreview({ a }: { a: AmountRule }) {
  const { t, i18n } = useTranslation();
  const values = dialValues(a);
  const at = Math.max(0, values.findIndex((v) => Math.abs(v - a.start) < 1e-9));
  const shown = values.slice(Math.max(0, at - 1), at + 2);
  const unit = (i18n.language === "ar" ? a.unit_ar || a.unit : a.unit) ?? "";
  return (
    <div className="rounded-md border p-3" aria-label={t("choices.amount.previewDial")}>
      <p className="text-xs text-muted-foreground">{t("choices.amount.previewDial")}</p>
      <p className="mt-1 flex items-center justify-center gap-4 text-lg tabular-nums" dir="ltr">
        {shown.map((v) => (
          <span key={v} className={Math.abs(v - a.start) < 1e-9 ? "font-semibold" : "text-muted-foreground"}>
            {decimalsOf(a) ? v.toFixed(1) : String(v)}
          </span>
        ))}
        <span className="text-sm text-muted-foreground">{unit}</span>
      </p>
      {a.stops.length ? (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {a.stops.map((s, i) => (
            <li key={i} className="rounded-full border px-2 py-0.5 text-xs">
              {(i18n.language === "ar" ? s.label_ar || s.label : s.label) || "…"}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Step 2b: the amount on the dial. */
export function StepAmount({ doc, update, readOnly, problems }: StepProps) {
  const { t } = useTranslation();
  const a = doc.amount ?? emptyAmount();
  const set = (patch: Partial<AmountRule>) => update((d) => ({ ...d, amount: { ...(d.amount ?? emptyAmount()), ...patch } }));
  const setLevel = (i: number, patch: Partial<Level>) => set({ stops: a.stops.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
  const bad = (field: string) => problemsOfField(problems, field).some((p) => p.blocking);
  const unitLabel = a.unit?.trim() || "";
  const oldTill = a.if_untouched === "sell_none" && a.start > 0;

  return (
    <section className="space-y-5">
      <StepHeading>{t("choices.amount.title")}</StepHeading>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="amount-unit">{t("choices.amount.unit")}</Label>
          <Input id="amount-unit" maxLength={12} className="w-32" value={a.unit ?? ""} disabled={readOnly} aria-invalid={bad("amount.unit")} onChange={(e) => set({ unit: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="amount-unit-ar">{t("choices.amount.unitAr")}</Label>
          <Input id="amount-unit-ar" maxLength={12} dir="rtl" className="w-32" value={a.unit_ar ?? ""} disabled={readOnly} onChange={(e) => set({ unit_ar: e.target.value })} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>{t("choices.amount.from")}</span>
        <NumberBox value={a.min} label={t("choices.amount.from")} disabled={readOnly} invalid={bad("amount.min")} onValue={(n) => set({ min: n })} />
        <span>{t("choices.amount.to")}</span>
        <NumberBox value={a.max} label={t("choices.amount.to")} disabled={readOnly} invalid={bad("amount.max")} onValue={(n) => set({ max: n })} />
        <span>{t("choices.amount.step")}</span>
        <NumberBox value={a.step} label={t("choices.amount.step")} disabled={readOnly} invalid={bad("amount.step")} onValue={(n) => set({ step: n })} />
        <span>{t("choices.amount.start")}</span>
        <NumberBox value={a.start} label={t("choices.amount.start")} disabled={readOnly} invalid={bad("amount.start")} onValue={(n) => set({ start: n })} />
      </div>
      <Note>{t("choices.amount.decimalsNote")}</Note>
      <ProblemList doc={doc} problems={problems.filter((p) => p.field.startsWith("amount.") && !p.field.startsWith("amount.stops") && !p.field.startsWith("amount.price") && !p.field.startsWith("amount.unit_recipe"))} />

      <div className="space-y-2" role="radiogroup" aria-label={t("choices.amount.untouchedTitle")}>
        <p className="text-sm font-medium">{t("choices.amount.untouchedTitle")}</p>
        <RadioRow name="amount-untouched" checked={a.if_untouched === "sell_start"} disabled={readOnly} onChange={() => set({ if_untouched: "sell_start" })} label={t("choices.amount.sellStart")} />
        <RadioRow name="amount-untouched" checked={a.if_untouched === "sell_none"} disabled={readOnly} onChange={() => set({ if_untouched: "sell_none" })} label={t("choices.amount.sellNone")} />
        {oldTill ? <Note>{t("choices.amount.oldTillWarning", { amount: `${amountText(a.start)} ${unitLabel}`.trim() })}</Note> : null}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">{t("choices.amount.levels")}</p>
        <ul className="space-y-2">
          {a.stops.map((s, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2" data-level-row={i}>
              <Input className="w-32" maxLength={40} value={s.label} disabled={readOnly} aria-label={t("choices.amount.levelLabel")} placeholder={t("choices.amount.levelLabel")} onChange={(e) => setLevel(i, { label: e.target.value })} />
              <Input className="w-32" dir="rtl" maxLength={40} value={s.label_ar ?? ""} disabled={readOnly} aria-label={t("choices.amount.levelLabelAr")} placeholder={t("choices.amount.levelLabelAr")} onChange={(e) => setLevel(i, { label_ar: e.target.value })} />
              <span className="text-sm">{t("choices.amount.levelAt")}</span>
              <NumberBox value={s.amount} label={t("choices.amount.levelAt")} disabled={readOnly} invalid={bad(`amount.stops[${i}]`)} onValue={(n) => setLevel(i, { amount: n })} />
              <span className="text-sm text-muted-foreground">{unitLabel}</span>
              <Button type="button" variant="ghost" size="icon" disabled={readOnly} aria-label={t("choices.options.delete")} onClick={() => set({ stops: a.stops.filter((_, k) => k !== i) })}>
                <Trash2 className="size-4" />
              </Button>
              <ProblemList doc={doc} problems={problemsOfField(problems, `amount.stops[${i}]`)} className="basis-full" />
            </li>
          ))}
        </ul>
        <ProblemList doc={doc} problems={problems.filter((p) => p.field === "amount.stops")} />
        <Button type="button" variant="outline" size="sm" disabled={readOnly || a.stops.length >= MOST_LEVELS} onClick={() => set({ stops: [...a.stops, { label: "", label_ar: "", amount: a.min }] })}>
          <Plus className="me-1 size-4" aria-hidden />
          {t("choices.amount.levelAdd")}
        </Button>
      </div>

      <DialPreview a={a} />
    </section>
  );
}
