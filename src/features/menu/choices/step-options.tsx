import { useTranslation } from "react-i18next";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { numberOf, newOption, pickOf, presetOf, problemsOfField, replaceAllows, staffDefaultApplies, withStaffDefault, type ChoiceOption, type PickPreset } from "./choice-doc";
import { Note, ProblemList, RadioRow, StepHeading } from "./parts";
import type { StepProps } from "./step-types";

function Row({ option, index, props }: { option: ChoiceOption; index: number; props: StepProps }) {
  const { t } = useTranslation();
  const { doc, update, readOnly, problems } = props;
  const sortable = useSortable({ id: option.id, disabled: readOnly });
  const mine = problemsOfField(problems, `options[${index}]`);
  const set = (patch: Partial<ChoiceOption>) => update((d) => ({ ...d, options: d.options.map((o) => (o.id === option.id ? { ...o, ...patch } : o)) }));
  return (
    <li
      ref={sortable.setNodeRef}
      style={{ transform: CSS.Transform.toString(sortable.transform), transition: sortable.transition }}
      className="rounded-md border bg-card p-2"
      data-option-row={index}
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="cursor-grab touch-none text-muted-foreground"
          aria-label={t("choices.options.drag")}
          disabled={readOnly}
          {...sortable.attributes}
          {...sortable.listeners}
        >
          <GripVertical className="size-4" />
        </button>
        <Input
          className="min-w-32 flex-1"
          maxLength={80}
          value={option.name}
          disabled={readOnly}
          placeholder={t("choices.options.name")}
          aria-label={t("choices.options.name")}
          aria-invalid={mine.some((p) => p.blocking)}
          onChange={(e) => set({ name: e.target.value })}
        />
        <Input
          className="min-w-32 flex-1"
          dir="rtl"
          maxLength={80}
          value={option.name_ar ?? ""}
          disabled={readOnly}
          placeholder={t("choices.options.nameAr")}
          aria-label={t("choices.options.nameAr")}
          onChange={(e) => set({ name_ar: e.target.value })}
        />
        <label className="flex items-center gap-1.5 text-sm">
          <Switch checked={option.is_active} disabled={readOnly} onCheckedChange={(on) => set({ is_active: on })} aria-label={option.is_active ? t("choices.options.on") : t("choices.options.off")} />
          <span>{option.is_active ? t("choices.options.on") : t("choices.options.off")}</span>
        </label>
        <Button type="button" variant="ghost" size="icon" disabled={readOnly} aria-label={t("choices.options.delete")} onClick={() => update((d) => ({ ...d, options: d.options.filter((o) => o.id !== option.id), prices: d.prices.filter((p) => p.option_id !== option.id) }))}>
          <Trash2 className="size-4" />
        </Button>
      </div>
      <ProblemList doc={doc} problems={mine} className="mt-1 ps-6" />
    </li>
  );
}

/** Step 2a: the options of a list, and how many may be picked. */
export function StepOptions(props: StepProps) {
  const { t } = useTranslation();
  const { doc, update, readOnly, problems, lookups } = props;
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const preset = presetOf(doc.pick);
  const replaces = doc.stock.effect === "replace";
  const categoryName = lookups.ingredientCategories.find((c) => c.id === doc.stock.category_id)?.name ?? t("choices.stock.category");

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    update((d) => {
      const from = d.options.findIndex((o) => o.id === e.active.id);
      const to = d.options.findIndex((o) => o.id === e.over?.id);
      return from < 0 || to < 0 ? d : { ...d, options: arrayMove(d.options, from, to) };
    });
  };

  const setPreset = (p: PickPreset) => update((d) => ({ ...d, pick: pickOf(p, d.pick) }));
  const presets: { key: PickPreset; label: string; hint?: string }[] = [
    { key: "exactly_one", label: t("choices.options.exactlyOne"), hint: t("choices.options.exactlyOneHint") },
    { key: "one_at_most", label: t("choices.options.oneAtMost"), hint: t("choices.options.oneAtMostHint") },
    { key: "any", label: t("choices.options.any"), hint: t("choices.options.anyHint") },
    { key: "between", label: t("choices.options.between") },
  ];
  const activeOptions = doc.options.filter((o) => o.is_active);

  return (
    <section className="space-y-5">
      <StepHeading>{t("choices.options.title")}</StepHeading>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={doc.options.map((o) => o.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-2">
            {doc.options.map((o, i) => (
              <Row key={o.id} option={o} index={i} props={props} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <ProblemList doc={doc} problems={problems.filter((p) => p.field === "options")} />
      <Button type="button" variant="outline" size="sm" disabled={readOnly} onClick={() => update((d) => ({ ...d, options: [...d.options, newOption()] }))}>
        <Plus className="me-1 size-4" aria-hidden />
        {t("choices.options.add")}
      </Button>

      <div className="space-y-2" role="radiogroup" aria-label={t("choices.options.pickTitle")}>
        <p className="text-sm font-medium">{t("choices.options.pickTitle")}</p>
        {presets.map((p) => (
          <RadioRow key={p.key} name="choice-pick" checked={preset === p.key} disabled={readOnly || (replaces && !replaceAllows(p.key))} onChange={() => setPreset(p.key)} label={p.label} hint={p.hint}>
            {p.key === "between" && preset === "between" ? (
              <span className="mt-2 flex flex-wrap items-center gap-2">
                <Input className="w-20" inputMode="numeric" aria-label={t("choices.options.between")} value={String(doc.pick?.min ?? 0)} disabled={readOnly} onChange={(e) => update((d) => ({ ...d, pick: { min: Math.max(0, Math.floor(numberOf(e.target.value) ?? 0)), max: d.pick?.max ?? null } }))} />
                <span>{t("choices.options.and")}</span>
                <Input
                  className="w-20"
                  inputMode="numeric"
                  aria-label={t("choices.options.and")}
                  placeholder={t("choices.options.noMax")}
                  value={doc.pick?.max == null ? "" : String(doc.pick.max)}
                  disabled={readOnly}
                  onChange={(e) => update((d) => ({ ...d, pick: { min: d.pick?.min ?? 0, max: numberOf(e.target.value) === null ? null : Math.floor(numberOf(e.target.value) as number) } }))}
                />
              </span>
            ) : null}
          </RadioRow>
        ))}
        <ProblemList doc={doc} problems={problemsOfField(problems, "pick")} />
        {replaces ? <Note>{t("choices.options.replaceForces", { category: categoryName })}</Note> : null}
      </div>

      {staffDefaultApplies(doc) ? (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span>{t("choices.options.staffDefault")}</span>
          <select
            className="h-9 rounded-md border border-input bg-transparent px-2 text-sm"
            value={doc.options.find((o) => o.staff_default)?.id ?? ""}
            disabled={readOnly}
            onChange={(e) => update((d) => withStaffDefault(d, e.target.value || null))}
          >
            <option value="">{t("choices.options.staffDefaultNone")}</option>
            {activeOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name || "…"}
              </option>
            ))}
          </select>
          <span className="text-muted-foreground">{t("choices.options.staffDefaultHint")}</span>
        </label>
      ) : null}
    </section>
  );
}
