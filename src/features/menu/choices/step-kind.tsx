import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/app/combobox";
import { useConfirm } from "@/components/app/confirm-dialog";
import { cn } from "@/lib/utils";
import { problemsOfField, switchKind, type ChoiceKind, type ChoiceSummary, type TemplateOffer } from "./choice-doc";
import { ProblemList, RadioRow, StepHeading } from "./parts";
import type { StepProps } from "./step-types";

interface Props extends StepProps {
  templates: TemplateOffer[];
  summaries: ChoiceSummary[];
  onTemplate: (offer: TemplateOffer) => void;
  onCopy: (id: string) => void;
  /** The drink the editor was opened from (Studio), by name: a new choice may be private to it. */
  ownerItemName?: string;
}

/** Step 1: name, Arabic name, the kind, and where a new choice starts from. */
export function StepKind({ doc, update, problems, readOnly, existing, templates, summaries, onTemplate, onCopy, itemId, ownerItemName }: Props) {
  const { t, i18n } = useTranslation();
  const confirm = useConfirm();
  const locked = !!doc.facts?.sold;
  const hasContent = doc.kind === "list" ? doc.options.some((o) => o.name.trim() || o.price > 0 || o.recipe.length) : !!doc.amount?.unit;

  const pickKind = async (kind: ChoiceKind) => {
    if (kind === doc.kind) return;
    if (hasContent) {
      const ok = await confirm({ title: t("choices.kind.switchTitle"), description: t("choices.kind.switchBody"), confirmLabel: t("choices.kind.switch") });
      if (!ok) return;
    }
    update((d) => switchKind(d, kind));
  };

  const copyOptions = useMemo(
    () =>
      summaries
        .filter((s) => s.id !== doc.id)
        .map((s) => ({ value: s.id, label: (i18n.language === "ar" && s.name_ar) || s.name, keywords: `${s.name} ${s.name_ar ?? ""}` })),
    [summaries, doc.id, i18n.language],
  );

  const offersOf = (kind: ChoiceKind) => templates.filter((o) => o.kind === kind);
  const templateList = (kind: ChoiceKind) =>
    offersOf(kind).length === 0 ? null : (
      <ul className="mt-2 flex flex-wrap gap-2">
        {offersOf(kind).map((o) => (
          <li key={o.key}>
            <Button
              type="button"
              size="sm"
              variant={doc.template === o.key ? "default" : "outline"}
              disabled={!o.fits || readOnly}
              onClick={() => onTemplate(o)}
              title={!o.fits && o.reason ? t([`choices.template.why.${o.reason}`, "choices.problem.unknown"]) : undefined}
            >
              {t(`choices.template.${o.key}`)}
            </Button>
            {!o.fits && o.reason ? <span className="mt-1 block max-w-48 text-xs text-muted-foreground">{t([`choices.template.why.${o.reason}`, "choices.problem.unknown"])}</span> : null}
          </li>
        ))}
      </ul>
    );

  return (
    <section className="space-y-5" aria-labelledby="choices-step-kind">
      <StepHeading>
        <span id="choices-step-kind">{t("choices.kind.title")}</span>
      </StepHeading>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="choice-name">{t("choices.kind.name")}</Label>
          <Input id="choice-name" maxLength={80} value={doc.name} disabled={readOnly} aria-invalid={problemsOfField(problems, "name").length > 0} onChange={(e) => update((d) => ({ ...d, name: e.target.value }))} />
          <ProblemList doc={doc} problems={problemsOfField(problems, "name")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="choice-name-ar">{t("choices.kind.nameAr")}</Label>
          <Input id="choice-name-ar" maxLength={80} dir="rtl" value={doc.name_ar ?? ""} disabled={readOnly} onChange={(e) => update((d) => ({ ...d, name_ar: e.target.value }))} />
        </div>
      </div>

      {!existing && itemId ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-[var(--color-primary)]"
            checked={!!doc.owner_item_id}
            disabled={readOnly}
            onChange={(e) => update((d) => ({ ...d, owner_item_id: e.target.checked ? itemId : null }))}
          />
          {t("choices.kind.privateTo", { item: ownerItemName ?? "" })}
        </label>
      ) : null}
      {!existing ? <p className="text-sm text-muted-foreground">{t("choices.kind.templates")}</p> : null}
      <div role="radiogroup" aria-label={t("choices.kind.title")} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <RadioRow name="choice-kind" checked={doc.kind === "list"} disabled={readOnly || (locked && doc.kind !== "list")} onChange={() => void pickKind("list")} label={t("choices.kind.list")} hint={t("choices.kind.listHint")} />
          {!existing || !locked ? templateList("list") : null}
        </div>
        <div>
          <RadioRow name="choice-kind" checked={doc.kind === "amount"} disabled={readOnly || (locked && doc.kind !== "amount")} onChange={() => void pickKind("amount")} label={t("choices.kind.amount")} hint={t("choices.kind.amountHint")} />
          {!existing || !locked ? templateList("amount") : null}
        </div>
      </div>
      {locked ? <p className="text-sm text-muted-foreground">{t("choices.kind.kindLocked")}</p> : null}
      <ProblemList doc={doc} problems={problems.filter((p) => p.code === "kind_locked")} />

      {!existing ? (
        <div className={cn("space-y-1.5")}>
          <div className="max-w-xs">
            <Combobox options={copyOptions} value={null} onChange={onCopy} placeholder={t("choices.kind.copy")} aria-label={t("choices.kind.copy")} disabled={readOnly} />
          </div>
        </div>
      ) : null}
    </section>
  );
}
