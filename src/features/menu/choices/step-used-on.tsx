import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, Plus, Settings2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { numberOf, pickOf, presetOf, problemsOfField, tickState, toggleDrinks, type ChoiceDoc, type Level, type PickPreset, type UsedOn } from "./choice-doc";
import { Note, ProblemList, StepHeading } from "./parts";
import type { StepProps } from "./step-types";

const selectCls = "h-9 rounded-md border border-input bg-transparent px-2 text-sm";

function Num({ value, onValue, label, disabled, placeholder }: { value: number | null | undefined; onValue: (n: number | null) => void; label: string; disabled?: boolean; placeholder?: string }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <Input
      className="w-20"
      inputMode="decimal"
      aria-label={label}
      placeholder={placeholder}
      disabled={disabled}
      value={text ?? (value == null ? "" : String(value))}
      onChange={(e) => {
        setText(e.target.value);
        onValue(numberOf(e.target.value));
      }}
      onBlur={() => setText(null)}
    />
  );
}

/** Where a value comes from, with Reset when it is the drink's own. */
function Source({ own, onReset, disabled }: { own: boolean; onReset: () => void; disabled?: boolean }) {
  const { t } = useTranslation();
  return (
    <span className="flex items-center gap-1 text-xs text-muted-foreground">
      {own ? t("choices.usedOn.drinksOwn") : t("choices.usedOn.fromChoice")}
      {own ? (
        <Button type="button" variant="ghost" size="sm" className="h-6 px-1.5" disabled={disabled} onClick={onReset}>
          {t("choices.usedOn.reset")}
        </Button>
      ) : null}
    </span>
  );
}

/** A list of named levels, editable. */
function LevelsEditor({ levels, onChange, disabled, unit }: { levels: Level[]; onChange: (l: Level[]) => void; disabled?: boolean; unit: string }) {
  const { t } = useTranslation();
  const set = (i: number, patch: Partial<Level>) => onChange(levels.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-2">
      {levels.map((l, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <Input className="w-28" maxLength={40} value={l.label} disabled={disabled} aria-label={t("choices.amount.levelLabel")} onChange={(e) => set(i, { label: e.target.value })} />
          <Input className="w-28" dir="rtl" maxLength={40} value={l.label_ar ?? ""} disabled={disabled} aria-label={t("choices.amount.levelLabelAr")} onChange={(e) => set(i, { label_ar: e.target.value })} />
          <span className="text-sm">{t("choices.amount.levelAt")}</span>
          <Num value={l.amount} label={t("choices.amount.levelAt")} disabled={disabled} onValue={(n) => set(i, { amount: n ?? 0 })} />
          <span className="text-sm text-muted-foreground">{unit}</span>
          <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label={t("choices.options.delete")} onClick={() => onChange(levels.filter((_, k) => k !== i))}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" disabled={disabled || levels.length >= 12} onClick={() => onChange([...levels, { label: "", label_ar: "", amount: 0 }])}>
        <Plus className="me-1 size-4" aria-hidden />
        {t("choices.amount.levelAdd")}
      </Button>
    </div>
  );
}

/** "Settings for <drink>": only what differs from the choice. */
function DrinkSettings({ doc, index, props }: { doc: ChoiceDoc; index: number; props: StepProps }) {
  const { t, i18n } = useTranslation();
  const { update, readOnly, problems } = props;
  const u = doc.used_on[index];
  const set = (patch: Partial<UsedOn>) => update((d) => ({ ...d, used_on: d.used_on.map((x, k) => (k === index ? { ...x, ...patch } : x)) }));
  const name = (i18n.language === "ar" ? u.item_name_ar || u.item_name : u.item_name) ?? "";
  const unit = (i18n.language === "ar" ? doc.amount?.unit_ar || doc.amount?.unit : doc.amount?.unit)?.trim() ?? "";
  const mine = problemsOfField(problems, `used_on[${index}]`);
  const preset = presetOf(u.pick ?? doc.pick);

  const setSize = (label: string, patch: { start?: number | null; max?: number | null }) => {
    const rest = u.sizes.filter((s) => s.label !== label);
    const cur = u.sizes.find((s) => s.label === label) ?? { label };
    const next = { ...cur, ...patch };
    set({ sizes: next.start == null && next.max == null ? rest : [...rest, next] });
  };

  return (
    <div className="mt-2 space-y-3 rounded-md border bg-muted/30 p-3" data-settings-for={u.item_id}>
      <p className="text-sm font-medium">{t("choices.usedOn.settingsFor", { item: name })}</p>

      {doc.kind === "list" ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>{t("choices.usedOn.howMany")}</span>
            <select
              className={selectCls}
              aria-label={t("choices.usedOn.howMany")}
              disabled={readOnly}
              value={u.pick ? preset : "same"}
              onChange={(e) => set({ pick: e.target.value === "same" ? null : pickOf(e.target.value as PickPreset, u.pick ?? doc.pick) })}
            >
              <option value="same">{t("choices.usedOn.sameAsChoice")}</option>
              <option value="exactly_one">{t("choices.options.exactlyOne")}</option>
              <option value="one_at_most">{t("choices.options.oneAtMost")}</option>
              <option value="any">{t("choices.options.any")}</option>
              <option value="between">{t("choices.options.between")}</option>
            </select>
            {u.pick?.min !== undefined && u.pick && presetOf(u.pick) === "between" ? (
              <>
                <Num value={u.pick.min} label={t("choices.options.between")} disabled={readOnly} onValue={(n) => set({ pick: { min: Math.max(0, Math.floor(n ?? 0)), max: u.pick?.max ?? null } })} />
                <span>{t("choices.options.and")}</span>
                <Num value={u.pick.max} placeholder={t("choices.options.noMax")} label={t("choices.options.and")} disabled={readOnly} onValue={(n) => set({ pick: { min: u.pick?.min ?? 0, max: n === null ? null : Math.floor(n) } })} />
              </>
            ) : null}
            <Source own={!!u.pick} disabled={readOnly} onReset={() => set({ pick: null })} />
          </div>
          <fieldset className="space-y-1">
            <legend className="text-sm">
              {t("choices.usedOn.offers")}: {u.offers_all ? t("choices.usedOn.offersAll") : t("choices.usedOn.offersSome", { count: u.offered_option_ids.length })}
            </legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={u.offers_all} disabled={readOnly} onChange={(e) => set({ offers_all: e.target.checked, offered_option_ids: e.target.checked ? [] : doc.options.map((o) => o.id) })} />
              {t("choices.usedOn.offersAll")}
            </label>
            {!u.offers_all
              ? doc.options.map((o) => (
                  <label key={o.id} className="ms-6 flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-[var(--color-primary)]"
                      checked={u.offered_option_ids.includes(o.id)}
                      disabled={readOnly}
                      onChange={(e) => set({ offered_option_ids: e.target.checked ? [...u.offered_option_ids, o.id] : u.offered_option_ids.filter((x) => x !== o.id) })}
                    />
                    {(i18n.language === "ar" && o.name_ar ? o.name_ar : o.name) || "…"}
                  </label>
                ))
              : null}
          </fieldset>
        </div>
      ) : (
        <div className="space-y-3">
          {(u.size_labels ?? []).length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-sm">{t("choices.usedOn.perSize")}</p>
              {(u.size_labels ?? []).map((size) => {
                const s = u.sizes.find((x) => x.label === size);
                return (
                  <div key={size} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="min-w-20">{size}</span>
                    <span>{t("choices.usedOn.sizeStarts")}</span>
                    <Num value={s?.start} label={`${size} ${t("choices.usedOn.sizeStarts")}`} disabled={readOnly} placeholder={doc.amount ? String(doc.amount.start) : undefined} onValue={(n) => setSize(size, { start: n })} />
                    <span>{t("choices.usedOn.sizeUpTo")}</span>
                    <Num value={s?.max} label={`${size} ${t("choices.usedOn.sizeUpTo")}`} disabled={readOnly} placeholder={doc.amount ? String(doc.amount.max) : undefined} onValue={(n) => setSize(size, { max: n })} />
                    <span className="text-muted-foreground">{unit}</span>
                    <Source own={!!s} disabled={readOnly} onReset={() => setSize(size, { start: null, max: null })} />
                  </div>
                );
              })}
            </div>
          ) : null}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>{t("choices.usedOn.levels")}</span>
              <select className={selectCls} aria-label={t("choices.usedOn.levels")} disabled={readOnly} value={u.stops == null ? "same" : "own"} onChange={(e) => set({ stops: e.target.value === "same" ? null : (doc.amount?.stops ?? []).map((s) => ({ ...s })) })}>
                <option value="same">{t("choices.usedOn.sameAsChoice")}</option>
                <option value="own">{t("choices.usedOn.ownList")}</option>
              </select>
              <Source own={u.stops != null} disabled={readOnly} onReset={() => set({ stops: null })} />
            </div>
            {u.stops != null ? <LevelsEditor levels={u.stops} unit={unit} disabled={readOnly} onChange={(l) => set({ stops: l })} /> : null}
          </div>
        </div>
      )}
      <ProblemList doc={doc} problems={mine} />
    </div>
  );
}

/** Step 5: drinks, per-drink settings, branch levels. */
export function StepUsedOn(props: StepProps) {
  const { t, i18n } = useTranslation();
  const { doc, update, readOnly, problems, lookups, itemId } = props;
  const [query, setQuery] = useState("");
  const [openSettings, setOpenSettings] = useState<string | null>(itemId ?? null);
  const [branchesOpen, setBranchesOpen] = useState(false);
  const focusRef = useRef<HTMLLIElement | null>(null);
  const ar = i18n.language === "ar";
  const owner = doc.owner_item_id ?? null;

  useEffect(() => {
    focusRef.current?.scrollIntoView?.({ block: "center" });
  }, [itemId]);

  const nameOf = (i: { name: string; name_translations?: unknown }) => {
    const tr = i.name_translations as Record<string, unknown> | null | undefined;
    return ar && tr && typeof tr.ar === "string" && tr.ar ? tr.ar : i.name;
  };

  const drinks = useMemo(() => {
    const known = new Map(lookups.items.map((i) => [i.id, { id: i.id, name: nameOf(i), plain: i.name, category_id: i.category_id ?? null, name_ar: (i.name_translations as { ar?: string } | null)?.ar ?? null }]));
    for (const u of doc.used_on) {
      if (!known.has(u.item_id)) known.set(u.item_id, { id: u.item_id, name: (ar ? u.item_name_ar || u.item_name : u.item_name) ?? u.item_id, plain: u.item_name ?? u.item_id, category_id: u.category_id ?? null, name_ar: u.item_name_ar ?? null });
    }
    return [...known.values()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookups.items, doc.used_on, ar]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const shown = drinks.filter((d) => !q || d.name.toLowerCase().includes(q) || d.plain.toLowerCase().includes(q));
    const cats = [...lookups.menuCategories].sort((a, b) => a.display_order - b.display_order);
    const out = cats.map((c) => ({ id: c.id, name: nameOf(c), items: shown.filter((d) => d.category_id === c.id) }));
    const known = new Set(cats.map((c) => c.id));
    out.push({ id: "_other", name: t("choices.usedOn.uncategorised"), items: shown.filter((d) => !d.category_id || !known.has(d.category_id)) });
    return out.filter((g) => g.items.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drinks, query, lookups.menuCategories, ar]);

  const indexOf = (id: string) => doc.used_on.findIndex((u) => u.item_id === id);
  const unit = (ar ? doc.amount?.unit_ar || doc.amount?.unit : doc.amount?.unit)?.trim() ?? "";
  const asItem = (d: { id: string; plain: string; name_ar: string | null; category_id: string | null }) => ({ id: d.id, name: d.plain, name_ar: d.name_ar, category_id: d.category_id });

  // A choice private to one drink: step 5 is "Only on <drink>".
  if (owner) {
    const idx = indexOf(owner);
    const who = drinks.find((d) => d.id === owner)?.name ?? "";
    return (
      <section className="space-y-4">
        <StepHeading>{t("choices.usedOn.title")}</StepHeading>
        <p className="text-sm">{t("choices.kind.privateTo", { item: who })}</p>
        {idx >= 0 ? <DrinkSettings doc={doc} index={idx} props={props} /> : null}
        <ProblemList doc={doc} problems={problems.filter((p) => p.step === "used_on" && !p.field.startsWith("used_on["))} />
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <StepHeading>{t("choices.usedOn.title")}</StepHeading>
      <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("choices.usedOn.search")} aria-label={t("choices.usedOn.search")} className="max-w-sm" />

      {drinks.length === 0 ? <p className="text-sm text-muted-foreground">{t("choices.usedOn.none")}</p> : null}
      <div className="space-y-4">
        {groups.map((g) => {
          const ids = g.items.map((d) => d.id);
          const tick = tickState(doc, ids);
          return (
            <div key={g.id} className="space-y-1" data-category={g.id}>
              <label className="flex items-center gap-2 text-sm font-medium">
                <Checkbox checked={tick} disabled={readOnly} aria-label={g.name} onCheckedChange={(v) => update((d) => toggleDrinks(d, g.items.map(asItem), v === true))} />
                {g.name}
                <span className="font-normal text-muted-foreground">{t("choices.usedOn.selectedCount", { selected: ids.filter((id) => indexOf(id) >= 0).length, total: ids.length })}</span>
              </label>
              <ul className="ms-6 space-y-1">
                {g.items.map((d) => {
                  const i = indexOf(d.id);
                  const on = i >= 0;
                  const u = on ? doc.used_on[i] : null;
                  return (
                    <li key={d.id} ref={d.id === itemId ? focusRef : undefined} data-drink={d.id}>
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <label className="flex items-center gap-2">
                          <Checkbox checked={on} disabled={readOnly} aria-label={d.name} onCheckedChange={(v) => update((x) => toggleDrinks(x, [asItem(d)], v === true))} />
                          {d.name}
                        </label>
                        {u && doc.kind === "list" ? (
                          <span className="text-muted-foreground">
                            {t("choices.usedOn.offers")}: {u.offers_all ? t("choices.usedOn.offersAll") : t("choices.usedOn.offersSome", { count: u.offered_option_ids.length })}
                          </span>
                        ) : null}
                        {u ? (
                          <Button type="button" variant="ghost" size="sm" onClick={() => setOpenSettings(openSettings === d.id ? null : d.id)} aria-expanded={openSettings === d.id}>
                            <Settings2 className="me-1 size-3.5" aria-hidden />
                            {t("choices.usedOn.settingsFor", { item: d.name })}
                          </Button>
                        ) : null}
                      </div>
                      {on && openSettings === d.id ? <DrinkSettings doc={doc} index={i} props={props} /> : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      <ProblemList doc={doc} problems={problems.filter((p) => p.step === "used_on" && !p.field.startsWith("used_on[") && !p.field.startsWith("branches"))} />

      {doc.kind === "amount" && lookups.branches.length > 0 ? (
        <Collapsible open={branchesOpen} onOpenChange={setBranchesOpen}>
          <CollapsibleTrigger className="flex items-center gap-1 text-sm font-medium">
            <ChevronRight className={`size-4 transition-transform rtl:rotate-180 ${branchesOpen ? "rotate-90 rtl:rotate-90" : ""}`} aria-hidden />
            {t("choices.usedOn.branchLevels")}
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3 space-y-3">
            {lookups.branches.map((b) => {
              const own = doc.branches.find((x) => x.branch_id === b.id);
              const k = doc.branches.findIndex((x) => x.branch_id === b.id);
              return (
                <div key={b.id} className="space-y-1.5" data-branch={b.id}>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="min-w-24 font-medium">{b.name}</span>
                    <select
                      className={selectCls}
                      aria-label={`${b.name} ${t("choices.usedOn.levels")}`}
                      disabled={readOnly}
                      value={own ? "own" : "same"}
                      onChange={(e) => update((d) => ({ ...d, branches: e.target.value === "same" ? d.branches.filter((x) => x.branch_id !== b.id) : [...d.branches, { branch_id: b.id, stops: (d.amount?.stops ?? []).map((s) => ({ ...s })) }] }))}
                    >
                      <option value="same">{t("choices.usedOn.sameAsChoice")}</option>
                      <option value="own">{t("choices.usedOn.ownList")}</option>
                    </select>
                    <Source own={!!own} disabled={readOnly} onReset={() => update((d) => ({ ...d, branches: d.branches.filter((x) => x.branch_id !== b.id) }))} />
                  </div>
                  {own ? <LevelsEditor levels={own.stops} unit={unit} disabled={readOnly} onChange={(l) => update((d) => ({ ...d, branches: d.branches.map((x, n) => (n === k ? { ...x, stops: l } : x)) }))} /> : null}
                </div>
              );
            })}
          </CollapsibleContent>
        </Collapsible>
      ) : null}

      <Note>{t("choices.usedOn.precedence")}</Note>
    </section>
  );
}
