import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm, useFormContext, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";
import { Info, Plus, Trash2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { BilingualField } from "@/components/app/bilingual-field";
import { Combobox, type ComboboxOption } from "@/components/app/combobox";
import { SegmentedControl } from "@/components/app/segmented-control";
import {
  createGroup,
  createOption,
  deleteModifierGroupAmount,
  deleteOption,
  getGroupUsage,
  getMenuItemDoses,
  listGroups,
  patchGroup,
  patchOption,
  putModifierGroupAmount,
  putOptionRecipe,
  useListCatalog,
  useListIngredientCategories,
  useListGroups,
} from "@/data/api/generated/api";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import type { GroupOut, OrgIngredient } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { findLostCreate } from "@/data/api/lost-create";
import { egpToPiastres, fmtMoney, fmtUnit, piastresToEgp } from "@/lib/format";
import { PaidFeatureLock } from "@/components/app/paid-feature-lock";
import { useHasFeature } from "@/hooks/use-plan";
import { draftRecipeCost } from "@/lib/recipe-cost";
import { cn } from "@/lib/utils";
import { arOf, invalidateCatalog } from "../util";
import { OptionSizeGrid } from "./option-size-grid";
import { DOSE_OFF, amountPlaces, doseBody, doseDraftOf, sameRule, type DoseRule } from "./dose";
import { useConfirm } from "@/components/app/confirm-dialog";
import { DoseSection, doseMessages, useDoseServer } from "./dose-section";
import { useStopMessages } from "./dose-stops-editor";
import { useGroupSizeLabels } from "./use-group-usage";
import {
  SWAP_SLUGS,
  SWAP_TYPES,
  effectToLegacyType,
  formPickRule,
  groupEffect,
  makeGroupSchema,
  optionRecipeLines,
  pickRuleToSelection,
  selectionToPickRule,
  type GroupFormInput,
  type GroupFormValues,
} from "./group-model";
import { isPickable } from "@/features/inventory/archive";

interface Props {
  orgId: string;
  /** null = create a new group. */
  group: GroupOut | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Items the group is attached to, when known (the groups page computes it). */
  usedOn?: number | null;
  onManageItems?: () => void;
  onSaved?: (group: GroupOut) => void;
  /** View without edit rights: every control disabled, no Save. */
  readOnly?: boolean;
}

const isLegacySwap = (type: string | null | undefined) => type === SWAP_TYPES.milk || type === SWAP_TYPES.beans;

const EMPTY: GroupFormInput = {
  name: "",
  name_ar: "",
  pick: "any",
  up_to: 1,
  effect: "adds",
  swap_category_id: "",
  is_active: true,
  options: [],
  amount: DOSE_OFF,
};

/**
 * Whether any item holds a per-size starting amount for this dose group. Read
 * fresh, when the precision is about to change; a failed read counts as "yes",
 * so the question is asked rather than amounts dropped unannounced.
 */
const hasSizeAmounts = async (groupId: string): Promise<boolean> => {
  try {
    const items = await getGroupUsage(groupId);
    const doses = await Promise.all(items.map((u) => getMenuItemDoses(u.item_id)));
    return doses.some((list) => list.some((d) => d.group_id === groupId && Object.keys(d.by_size).length > 0));
  } catch {
    return true;
  }
};

const recipeSig = (lines: { ingredient_id: string; quantity: number; unit: string; size_label: string | null }[]) =>
  JSON.stringify(lines.map((l) => [l.ingredient_id, Number(l.quantity), l.unit, l.size_label]));

/** An option as the server holds it: what a save compares against, and writes. */
interface OptionState {
  name: string;
  name_ar: string;
  price: number;
  is_active: boolean;
  is_default: boolean;
  sort: number;
  replaces: string | null;
  removes: string | null;
  /** `recipeSig` of its recipe lines. */
  recipe: string;
}

const sameOptionFields = (a: OptionState, b: OptionState): boolean =>
  a.name === b.name &&
  a.name_ar === b.name_ar &&
  a.price === b.price &&
  a.is_active === b.is_active &&
  a.is_default === b.is_default &&
  a.sort === b.sort &&
  a.replaces === b.replaces &&
  a.removes === b.removes;

/**
 * One opening's record of what its save already WROTE: the group it created,
 * each option it created or changed (as written), the options it deleted and
 * the dose rule it stored or cleared. A retry after a partial failure resumes
 * from it and is measured against it, not against the group as it was opened,
 * so what the manager undid in between is undone on the server too.
 */
function saveProgress() {
  let group: GroupOut | null = null;
  const deleted = new Set<string>();
  const written = new Map<string, OptionState>();
  let dose: DoseRule | null | undefined;
  let basis: { sort: number; taken: string[] } | null = null;
  return {
    /**
     * A new group's sort and the old-till types already taken, read from the
     * list once, at the first try (sweep T4): the page reads the list again
     * after a lost answer and the group that landed would move them, making
     * the retry another request with another client_ref.
     */
    createBasis: (make: () => { sort: number; taken: string[] }) => (basis ??= make()),
    group: () => group,
    setGroup: (g: GroupOut) => {
      group = g;
    },
    wasDeleted: (optionId: string) => deleted.has(optionId),
    markDeleted: (optionId: string) => {
      deleted.add(optionId);
    },
    written: (optionId: string) => written.get(optionId),
    writtenIds: () => [...written.keys()],
    wrote: (optionId: string, state: OptionState) => {
      written.set(optionId, state);
    },
    /** The rule an attempt stored (`null`: cleared), or undefined when none touched it. */
    dose: () => dose,
    setDose: (rule: DoseRule | null) => {
      dose = rule;
    },
  };
}

/**
 * The choice-group editor (MENU_MODELING_AUDIT §4.1). One form: name, pick
 * rule, "what does choosing do?", and the options inline with their price and
 * ingredient lines. Save writes the group, then each option (create / patch /
 * delete), then each option's recipe replace-set where it changed.
 *
 * The group's legacy type is derived from the effect (B3) and fixed after
 * creation: PatchGroupRequest has no `legacy_addon_type` yet, so an existing
 * group's effect can only move between "Nothing" and "Adds ingredients".
 */
export function GroupEditorDialog({ orgId, group, open, onOpenChange, usedOn, onManageItems, onSaved, readOnly = false }: Props) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const editing = !!group;

  // What choosing does to stock is the paid plan's inventory. A Free shop's
  // group is a note or a price: no ingredient catalog is read, and the effect
  // question is not asked (the effect stays "Nothing").
  const stock = useHasFeature("inventory");
  const catalogQ = useListCatalog(orgId, undefined, { query: { enabled: open && !!orgId && stock } });
  const catalog = useMemo(() => catalogQ.data ?? [], [catalogQ.data]);
  const catalogById = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);
  const groupsQ = useListGroups({ org_id: orgId }, { query: { enabled: open && !!orgId } });
  const categoriesQ = useListIngredientCategories(orgId, { query: { enabled: open && !!orgId && stock } });
  const categories = useMemo(() => categoriesQ.data ?? [], [categoriesQ.data]);
  // Size labels of the items this group is attached to: the per-size columns.
  const itemSizeLabels = useGroupSizeLabels(group?.id ?? null, open && !!group);
  const stopMessages = useStopMessages();

  const schema = useMemo(
    () =>
      makeGroupSchema({
        required: t("common.requiredField", "This field is required"),
        maxAtLeastOne: t("menu.groups.editor.maxAtLeastOne", "Must be at least 1"),
        swapNeedsIngredient: t("menu.groups.editor.swapNeedsIngredient", "Pick the ingredient this option pours"),
        swapNeedsCategory: t("menu.groups.editor.swapNeedsCategory", "Pick the ingredient category this group swaps"),
        duplicateIngredient: t("menu.groups.editor.duplicateIngredient", "This ingredient is already on this option"),
        qtyPositive: t("menu.groups.editor.qtyPositive", "Enter an amount above 0"),
        dose: doseMessages((key, fallback) => t(key, fallback), stopMessages),
      }),
    [t, stopMessages],
  );

  const form = useForm<GroupFormInput, unknown, GroupFormValues>({ resolver: zodResolver(schema), defaultValues: EMPTY });
  const options = useFieldArray({ control: form.control, name: "options" });

  // Seed from the group; each option carries its recipe lines (the form is the dirty store).
  const seeded = useMemo<GroupFormInput | null>(() => {
    if (!group) return stock ? EMPTY : { ...EMPTY, effect: "none" };
    if ((group.effect === "swaps" || isLegacySwap(group.legacy_addon_type)) && !group.swap_category_id && categoriesQ.isLoading) return null;
    const anyLines = group.options.some((o) => (o.recipe ?? []).length > 0);
    const effect = groupEffect(group, anyLines);
    const rule = selectionToPickRule(group);
    // Groups from before `swap_category_id`: the swap family's category by slug.
    const legacySlug =
      group.legacy_addon_type === SWAP_TYPES.beans ? SWAP_SLUGS.beans : group.legacy_addon_type === SWAP_TYPES.milk ? SWAP_SLUGS.milk : null;
    const swapCategoryId = group.swap_category_id ?? categories.find((c) => legacySlug && c.slug === legacySlug)?.id ?? "";
    return {
      name: group.name,
      name_ar: arOf(group.name_translations),
      pick: rule.kind,
      up_to: rule.kind === "up_to" ? rule.max : 1,
      effect,
      swap_category_id: swapCategoryId,
      is_active: group.is_active,
      amount: doseDraftOf(group.amount),
      options: [...group.options]
        .sort((a, b) => a.sort - b.sort)
        .map((o) => ({
          id: o.id,
          name: o.name,
          name_ar: arOf(o.name_translations),
          price: String(piastresToEgp(o.price)),
          is_active: o.is_active,
          is_default: o.is_default,
          swap_ingredient_id: o.replaces_ingredient_id ?? o.recipe?.[0]?.ingredient_id ?? "",
          removes_ingredient_id: o.removes_ingredient_id ?? "",
          lines: (o.recipe ?? []).map((l) => ({
            ingredient_id: l.ingredient_id,
            // As typed (before yield loss), so a line saved back unchanged is kept.
            quantity: String(l.usable_quantity ?? l.quantity),
            unit: l.unit,
            size_label: l.size_label ?? null,
          })),
        })),
    };
  }, [group, categories, categoriesQ.isLoading, stock]);

  // What an earlier attempt of this save already wrote, so a retry after a
  // partial failure resumes instead of creating the group or an option again
  // (options have no unique name: a second "Vanilla" reached the till, sweep
  // WEB-19). Created options get their id written into the form as they land.
  const [progress, setProgress] = useState(saveProgress);
  useEffect(() => {
    if (open) setProgress(saveProgress());
  }, [open]);
  // A create whose answer never came carries its client_ref again (sweep T4),
  // and the same request (its sort and old-till type: the progress's basis).
  const keys = useDialogAttemptKeys(open);

  // Seed once per opening: a background refetch must not wipe what's typed.
  const seededOnce = useRef(false);
  useEffect(() => {
    if (!open) seededOnce.current = false;
    else if (seeded && !seededOnce.current) {
      seededOnce.current = true;
      form.reset(seeded);
    }
  }, [open, seeded, form]);

  const effect = useWatch({ control: form.control, name: "effect" });
  const pick = useWatch({ control: form.control, name: "pick" });
  const dose = useWatch({ control: form.control, name: "amount.on" }) ?? false;
  // A server from before named stops keeps none of them: neither offered nor sent (DoseSection, doseBody).
  const { named, sugar } = useDoseServer(group?.amount, dose);
  const swapCategoryId = useWatch({ control: form.control, name: "swap_category_id" });
  const categoryOptions = useMemo<ComboboxOption[]>(
    () => categories.map((c) => ({ value: c.id, label: c.name })),
    [categories],
  );

  const ingredientOptions = useMemo<ComboboxOption[]>(
    () =>
      // Archived/inactive ones stay (hidden) so a saved line keeps its name.
      catalog.map((c) => ({ value: c.id, label: c.name, hint: fmtUnit(c.unit), keywords: c.category_name, hidden: !isPickable(c) })),
    [catalog],
  );
  const swapOptions = useMemo<ComboboxOption[]>(
    () =>
      catalog
        .filter((c) => c.category_id === swapCategoryId)
        .map((c) => ({ value: c.id, label: c.name, hint: fmtUnit(c.unit), hidden: !isPickable(c) })),
    [catalog, swapCategoryId],
  );

  const submit = async (v: GroupFormValues) => {
    const sel = pickRuleToSelection(formPickRule(v));
    const unitOf = (id: string) => catalogById.get(id)?.unit;
    // A dose's precision changing: the server drops the per-size starting amounts
    // that no longer fit (17.5 at whole numbers). Asked before anything is written.
    if (group?.amount && v.amount.on && amountPlaces(group.amount) !== v.amount.decimals && (await hasSizeAmounts(group.id))) {
      const ok = await confirm({
        title: t("menu.dose.decimalsTitle", { name: group.name, defaultValue: "Change the decimals of {{name}}?" }),
        description: t(
          "menu.dose.decimalsDesc",
          "Starting amounts set for a size that no longer fit the new decimals are removed. Those sizes then start at the group's starting amount.",
        ),
        confirmLabel: t("menu.dose.decimalsConfirm", "Change and save"),
        destructive: true,
      });
      if (!ok) return;
    }
    // A new group's create with no answer is looked for among the groups not known before this attempt.
    const knownBefore = new Set((groupsQ.data ?? []).map((g) => g.id));
    const creating = !(group ?? progress.group());
    try {
      let saved: GroupOut;
      const existing = group ?? progress.group();
      if (existing) {
        saved = await patchGroup(existing.id, {
          name: v.name,
          name_translations: { ...(existing.name_translations as object), ar: v.name_ar },
          selection_type: sel.selection_type,
          min_selections: sel.min_selections,
          // `null` clears the limit ("any number").
          max_selections: sel.max_selections,
          is_required: sel.is_required,
          is_active: v.is_active,
          effect: v.effect,
          // The server derives `legacy_addon_type` from the effect and category.
          swap_category_id: v.effect === "swaps" ? v.swap_category_id : null,
        });
      } else {
        const { sort, taken } = progress.createBasis(() => ({
          sort: groupsQ.data?.length ?? 0,
          taken: (groupsQ.data ?? []).map((g) => g.legacy_addon_type).filter((x): x is string => !!x),
        }));
        const act = {
          name: v.name,
          name_translations: v.name_ar ? { ar: v.name_ar } : {},
          ...sel,
          sort,
          effect: v.effect,
          swap_category_id: v.effect === "swaps" ? v.swap_category_id : null,
          // Swaps: derived server-side from the category. Others: a name-derived type old tills show as its own section.
          legacy_addon_type: v.effect === "swaps" ? null : effectToLegacyType(v.effect, null, v.name, taken),
        };
        saved = await createGroup({ ...act, client_ref: keys.keyFor(act) });
        progress.setGroup(saved);
        if (!v.is_active) saved = await patchGroup(saved.id, { is_active: false });
      }

      const originals = new Map((group?.options ?? []).map((o) => [o.id, o]));
      const seededById = new Map((seeded?.options ?? []).filter((o) => o.id).map((o) => [o.id!, o]));
      // What the server holds for an option: what an earlier attempt of this
      // save wrote, else what the group was opened with.
      const baseline = (id: string): OptionState | undefined => {
        const w = progress.written(id);
        if (w) return w;
        const o = originals.get(id);
        if (!o) return undefined;
        const before = seededById.get(id);
        return {
          name: o.name,
          name_ar: arOf(o.name_translations),
          price: o.price,
          is_active: o.is_active,
          is_default: o.is_default,
          sort: o.sort,
          replaces: o.replaces_ingredient_id ?? null,
          removes: o.removes_ingredient_id ?? null,
          recipe: recipeSig(
            before
              ? optionRecipeLines(
                  (seeded?.effect ?? v.effect) as GroupFormValues["effect"],
                  before as GroupFormValues["options"][number],
                  unitOf,
                )
              : [],
          ),
        };
      };
      const kept = new Set(v.options.map((o) => o.id).filter(Boolean));
      // Gone from the form: the group's own options and any an earlier attempt created.
      for (const id of new Set([...originals.keys(), ...progress.writtenIds()])) {
        if (kept.has(id) || progress.wasDeleted(id)) continue;
        await deleteOption(id);
        progress.markDeleted(id);
      }

      for (const [sort, o] of v.options.entries()) {
        const price = egpToPiastres(o.price);
        const swapIng = v.effect === "swaps" && o.swap_ingredient_id ? o.swap_ingredient_id : null;
        // Kept whatever the effect: the picker is only shown off swaps, and a hidden value is not dropped.
        const removesIng = o.removes_ingredient_id || null;
        const next = optionRecipeLines(v.effect, o, unitOf);
        const want: OptionState = {
          name: o.name,
          name_ar: o.name_ar,
          price,
          is_active: o.is_active,
          is_default: o.is_default,
          sort,
          replaces: swapIng,
          removes: removesIng,
          recipe: recipeSig(next),
        };
        let optionId = o.id;
        let held: OptionState;
        if (!optionId) {
          const act = {
            name: o.name,
            name_translations: o.name_ar ? { ar: o.name_ar } : {},
            price,
            is_active: o.is_active,
            replaces_ingredient_id: swapIng,
            removes_ingredient_id: removesIng,
          };
          optionId = (await createOption(saved.id, { ...act, client_ref: keys.keyFor({ group: saved.id, sort, ...act }) })).id;
          // A retry patches it from here on, never creates it again.
          form.setValue(`options.${sort}.id`, optionId);
          held = { ...want, sort: 0, is_default: false, recipe: recipeSig([]) };
          progress.wrote(optionId, held);
          // CreateOptionRequest has no sort/is_default: set them right after.
          await patchOption(optionId, { sort, is_default: o.is_default });
          held = { ...held, sort, is_default: o.is_default };
          progress.wrote(optionId, held);
        } else {
          const base = baseline(optionId);
          held = base ?? { ...want, recipe: recipeSig([]) };
          if (!base || !sameOptionFields(base, want)) {
            const prevTranslations = originals.get(optionId)?.name_translations;
            await patchOption(optionId, {
              name: o.name,
              name_translations: prevTranslations ? { ...(prevTranslations as object), ar: o.name_ar } : o.name_ar ? { ar: o.name_ar } : {},
              price,
              is_active: o.is_active,
              is_default: o.is_default,
              sort,
              // `null` clears the swap link (e.g. the group stopped swapping).
              replaces_ingredient_id: swapIng,
              removes_ingredient_id: removesIng,
            });
            held = { ...want, recipe: held.recipe };
            progress.wrote(optionId, held);
          }
        }
        if (want.recipe !== held.recipe) {
          await putOptionRecipe(optionId, next);
          progress.wrote(optionId, { ...held, recipe: want.recipe });
        }
      }

      // The dose rule, last: by now the group adds ingredients and its option is saved.
      // Switching a dose off also deletes its items' per-size starting amounts.
      // Measured against what an earlier attempt stored, else the group as opened.
      const written = progress.dose();
      const storedRule = written !== undefined ? written : (group?.amount ?? null);
      if (v.amount.on) {
        const rule = doseBody(v.amount, named);
        if (!storedRule || !sameRule(storedRule, rule)) {
          await putModifierGroupAmount(saved.id, rule);
          progress.setDose(rule);
        }
      } else if (storedRule) {
        await deleteModifierGroupAmount(saved.id);
        progress.setDose(null);
      }

      toast.success(t("common.savedChanges", "Changes saved"));
      void invalidateCatalog();
      if (onSaved) {
        // `saved` predates the option writes; hand back the group with its options.
        const fresh = await listGroups({ org_id: orgId }).catch(() => []);
        onSaved(fresh.find((g) => g.id === saved.id) ?? saved);
      }
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
      // The create itself got no answer: once the page is read again, the group this save made (same
      // name and effect, not known before) is the one a retry finishes (FDASH-F2). Save stays held meanwhile.
      if (creating && !progress.group()) {
        const found = await findLostCreate(e, async () =>
          (await listGroups({ org_id: orgId })).find((g) => g.name === v.name && g.effect === v.effect && !knownBefore.has(g.id)),
        );
        if (found) {
          progress.setGroup(found);
          toast.success(t("errors.saveFoundSaved", "It was saved."));
          return submit(v);
        }
      }
    }
  };

  const busy = form.formState.isSubmitting;
  const loading = editing && !seeded;

  const pickOptions = [
    { value: "exactly_one" as const, label: t("menu.groups.pick.exactlyOne", "Exactly 1") },
    { value: "up_to" as const, label: t("menu.groups.pick.upTo", "Up to…") },
    { value: "any" as const, label: t("menu.groups.pick.any", "Any number") },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("menu.groups.editor.editTitle", "Edit choice group") : t("menu.groups.editor.newTitle", "New choice group")}
          </DialogTitle>
          <DialogDescription>
            {t("menu.groups.editor.desc", "A set of choices the cashier offers on an item, like Milk or Red Bull Type.")}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="grid place-items-center py-10">
            <Spinner className="text-muted-foreground" />
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)}>
              <fieldset disabled={readOnly} className="space-y-6">
              <BilingualField
                control={form.control}
                enName="name"
                arName="name_ar"
                label={t("common.name", "Name")}
                arLabel={t("menu.groups.editor.arabicName", "Arabic name")}
              />

              {/* Active: off keeps the group in the list (shown "Inactive") so it can be turned back on. */}
              <FormField
                control={form.control}
                name="is_active"
                render={({ field }) => (
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                    {t("menu.groups.editor.activeLabel", "Active")}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      {t("menu.groups.editor.activeHelp", "Off: the group stops being offered. It stays in this list so you can turn it back on.")}
                    </span>
                  </label>
                )}
              />

              {/* What does choosing do? Stock: the paid plan (an existing group that already moves stock keeps its say). */}
              {stock || effect !== "none" ? (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t("menu.groups.editor.effectLabel", "What does choosing do?")}</legend>
                <FormField
                  control={form.control}
                  name="effect"
                  render={({ field }) => (
                    <div role="radiogroup" aria-label={t("menu.groups.editor.effectLabel", "What does choosing do?")} className="space-y-1.5">
                      {(["none", "adds", "swaps"] as const).map((value) => {
                        return (
                          <label
                            key={value}
                            className={cn(
                              "flex items-center gap-2 rounded-md border px-3 py-2 text-sm",
                              field.value === value && "border-primary bg-accent/50",
                            )}
                          >
                            <input
                              type="radio"
                              name={field.name}
                              value={value}
                              checked={field.value === value}
                              // A dose deducts its option's recipe: while it is one, the group adds ingredients.
                              disabled={dose && value !== "adds"}
                              onChange={() => field.onChange(value)}
                              className="accent-primary"
                            />
                            {value === "none" ? (
                              t("menu.groups.effect.none", "Nothing to stock (just a note or a price)")
                            ) : value === "adds" ? (
                              t("menu.groups.effect.adds", "Adds ingredients")
                            ) : (
                              <span className="flex flex-wrap items-center gap-2">
                                {t("menu.groups.effect.swapsPrefix", "Swaps the drink's")}
                                <FormField
                                  control={form.control}
                                  name="swap_category_id"
                                  render={({ field: cat }) => (
                                    <FormItem className="space-y-0">
                                      <Combobox
                                        options={categoryOptions}
                                        value={cat.value || null}
                                        onChange={(id) => {
                                          cat.onChange(id);
                                          field.onChange("swaps");
                                        }}
                                        placeholder={t("menu.groups.editor.swapCategoryPh", "Ingredient category")}
                                        className="w-48"
                                        disabled={dose}
                                      />
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                {t("menu.groups.effect.swapsSuffix", "for the chosen one")}
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  )}
                />
                {effect === "none" && editing ? (
                  <p className="text-xs text-muted-foreground">
                    {t("menu.groups.editor.noneClears", "Saving as Nothing removes the ingredient lines from these options.")}
                  </p>
                ) : null}
              </fieldset>
              ) : (
                <PaidFeatureLock
                  feature="inventory"
                  title={t("menu.groups.editor.effectLabel", "What does choosing do?")}
                  preview={
                    <p className="rounded-md border px-3 py-2 text-sm text-muted-foreground">
                      {t("menu.groups.effect.adds", "Adds ingredients")} · {t("menu.groups.effect.swapsPrefix", "Swaps the drink's")} …
                    </p>
                  }
                />
              )}

              {/* Sold as an amount (the dose): stock is the paid plan's, like the effect above. */}
              {stock || dose ? <DoseSection groupName={group?.name ?? ""} stored={!!group?.amount} named={named} sugar={sugar} /> : null}

              {/* Customer must pick. Not asked of a dose: "how many may be picked"
                  means nothing for an amount, and the till shows a dial. The
                  stored rule is left as it was, so switching the dose off
                  brings the question back with its old answer. */}
              {dose ? null : (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t("menu.groups.editor.pickLabel", "Customer must pick")}</legend>
                {effect === "swaps" ? (
                  <p className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                    {t("menu.groups.editor.swapExactlyOne", "Exactly 1. A drink has one milk and one bean, so a swap group always takes exactly one choice.")}
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <FormField
                      control={form.control}
                      name="pick"
                      render={({ field }) => <SegmentedControl value={field.value} onChange={field.onChange} options={pickOptions} />}
                    />
                    {pick === "up_to" ? (
                      <FormField
                        control={form.control}
                        name="up_to"
                        render={({ field }) => (
                          <FormItem className="flex items-center gap-2 space-y-0">
                            <FormControl>
                              <Input
                                type="number"
                                min="1"
                                step="1"
                                className="h-9 w-20 tabular"
                                aria-label={t("menu.groups.editor.upToCount", "Most choices")}
                                {...field}
                                value={field.value as number | string}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ) : null}
                  </div>
                )}
              </fieldset>
              )}

              {/* Options */}
              <fieldset className="space-y-3">
                <legend className="text-sm font-medium">{t("menu.groups.editor.optionsLabel", "Options")}</legend>
                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {effect === "swaps"
                    ? t("menu.groups.editor.swapHelp", "The drink's own recipe decides the default and the amount (e.g. Latte 280 g). Choosing Oat pours 280 g of Oat Milk instead. The price is what the option adds on top.")
                    : effect === "adds"
                      ? t("menu.groups.editor.addsHelp", "These amounts are deducted on top of the drink's recipe whenever the option is chosen.")
                      : t("menu.groups.editor.noneHelp", "Choosing an option only changes the price and the ticket. No stock moves.")}
                </p>
                {effect === "swaps" && swapOptions.length === 0 && !catalogQ.isLoading ? (
                  <p className="text-xs text-destructive">
                    {swapCategoryId
                      ? t("menu.groups.editor.noSwapIngredients", "No active ingredient is in this category yet. Put them in it under Inventory settings.")
                      : t("menu.groups.editor.swapPickCategory", "Pick the ingredient category this group swaps.")}
                  </p>
                ) : null}

                {options.fields.map((f, i) => (
                  <OptionRow
                    key={f.id}
                    index={i}
                    control={form.control}
                    effect={effect}
                    swapOptions={swapOptions}
                    ingredientOptions={ingredientOptions}
                    catalogById={catalogById}
                    itemSizeLabels={itemSizeLabels}
                    stock={stock}
                    onDefaultOn={() => {
                      // One default per single-choice group.
                      if (effect !== "swaps" && pick !== "exactly_one" && !(pick === "up_to" && form.getValues("up_to") === 1)) return;
                      form.getValues("options").forEach((_, k) => {
                        if (k !== i) form.setValue(`options.${k}.is_default`, false, { shouldDirty: true });
                      });
                    }}
                    onRemove={() => options.remove(i)}
                  />
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    options.append({
                      name: "",
                      name_ar: "",
                      price: "0",
                      is_active: true,
                      is_default: false,
                      swap_ingredient_id: "",
                      removes_ingredient_id: "",
                      lines: [],
                    })
                  }
                >
                  <Plus className="size-4" /> {t("menu.groups.editor.addOption", "Add option")}
                </Button>
              </fieldset>

              {editing && usedOn != null ? (
                <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-sm">
                  <span>{t("menu.groups.usedOn", { count: usedOn, defaultValue: "Used on {{count}} items" })}</span>
                  {onManageItems ? (
                    <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={onManageItems}>
                      {t("menu.groups.manage", "Manage…")}
                    </Button>
                  ) : null}
                </div>
              ) : null}

              </fieldset>
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  {readOnly ? t("common.close", "Close") : t("common.cancel", "Cancel")}
                </Button>
                {readOnly ? null : (
                  <Button type="submit" loading={busy}>
                    {t("common.save", "Save")}
                  </Button>
                )}
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface OptionRowProps {
  index: number;
  control: Control<GroupFormInput, unknown, GroupFormValues>;
  effect: GroupFormInput["effect"];
  swapOptions: ComboboxOption[];
  ingredientOptions: ComboboxOption[];
  catalogById: Map<string, OrgIngredient>;
  /** Size labels of the items the group is attached to. */
  itemSizeLabels: string[];
  /** The shop counts stock (paid plan): an option may take an ingredient out. */
  stock: boolean;
  /** Called when this option becomes the default, so single-choice groups keep one. */
  onDefaultOn: () => void;
  onRemove: () => void;
}

/** The "Takes out" picker's "nothing" row (cmdk needs a non-empty value). */
const TAKES_NOTHING = "__nothing__";

function OptionRow({ index, control, effect, swapOptions, ingredientOptions, catalogById, itemSizeLabels, stock, onDefaultOn, onRemove }: OptionRowProps) {
  const { t } = useTranslation();
  const takesOutOptions = useMemo<ComboboxOption[]>(
    () => [{ value: TAKES_NOTHING, label: t("menu.groups.editor.takesNothing", "Nothing") }, ...ingredientOptions],
    [ingredientOptions, t],
  );
  const { setValue, formState } = useFormContext<GroupFormInput, unknown, GroupFormValues>();
  const lines = useFieldArray({ control, name: `options.${index}.lines` });
  const watchedLines = useWatch({ control, name: `options.${index}.lines` });
  // Attached items' sizes, plus any label already on a line (e.g. a size since renamed).
  const sizeLabels = useMemo(() => {
    const set = new Set(itemSizeLabels);
    for (const l of watchedLines ?? []) if (l.size_label) set.add(l.size_label);
    return [...set];
  }, [itemSizeLabels, watchedLines]);

  const cost = useMemo(
    () =>
      effect !== "adds" || !watchedLines?.length
        ? null
        : draftRecipeCost(
            watchedLines.map((l) => ({ ingredient: catalogById.get(l.ingredient_id), quantity: String(l.quantity), unit: l.unit })),
          ),
    [effect, watchedLines, catalogById],
  );

  return (
    <div className="rounded-lg border p-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_7rem_auto_auto_auto] sm:items-end">
        <FormField
          control={control}
          name={`options.${index}.name`}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs text-muted-foreground">{t("common.name", "Name")}</FormLabel>
              <FormControl>
                <Input {...field} placeholder={t("menu.groups.editor.optionNamePh", "e.g. Oat")} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`options.${index}.name_ar`}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs text-muted-foreground">{t("menu.groups.editor.arabicName", "Arabic name")}</FormLabel>
              <FormControl>
                <Input dir="rtl" {...field} />
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`options.${index}.price`}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-xs text-muted-foreground">{t("menu.groups.editor.priceAdds", "Adds (EGP)")}</FormLabel>
              <FormControl>
                <Input type="number" inputMode="decimal" step="0.01" min="0" className="tabular" {...field} value={field.value as number | string} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`options.${index}.is_active`}
          render={({ field }) => (
            <label className="flex h-9 items-center gap-2 text-xs text-muted-foreground">
              <Switch checked={field.value} onCheckedChange={field.onChange} />
              {t("common.active", "Active")}
            </label>
          )}
        />
        <FormField
          control={control}
          name={`options.${index}.is_default`}
          render={({ field }) => (
            <label className="flex h-9 items-center gap-2 text-xs text-muted-foreground">
              <Switch
                checked={field.value}
                onCheckedChange={(on) => {
                  field.onChange(on);
                  if (on) onDefaultOn();
                }}
              />
              {t("menu.groups.editor.isDefault", "Default")}
            </label>
          )}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-destructive"
          aria-label={t("menu.groups.editor.removeOption", "Remove option")}
          onClick={onRemove}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      {effect === "swaps" ? (
        <FormField
          control={control}
          name={`options.${index}.swap_ingredient_id`}
          render={({ field }) => (
            <FormItem className="mt-2">
              <FormLabel className="text-xs text-muted-foreground">{t("menu.groups.editor.usesIngredient", "Uses ingredient")}</FormLabel>
              <Combobox options={swapOptions} value={field.value || null} onChange={field.onChange} className="sm:w-72" />
              <FormMessage />
            </FormItem>
          )}
        />
      ) : effect === "adds" ? (
        <div className="mt-2 space-y-2">
          <span className="block text-xs font-medium text-muted-foreground">{t("menu.groups.editor.deducts", "Deducts")}</span>
          <OptionSizeGrid
            gridId={`opt-${index}`}
            lines={watchedLines ?? []}
            sizeLabels={sizeLabels}
            onChange={(next) => setValue(`options.${index}.lines`, next, { shouldDirty: true, shouldValidate: formState.isSubmitted })}
            catalogById={catalogById}
            ingredientOptions={ingredientOptions}
          >
            <div className="space-y-2">
              {lines.fields.map((lf, j) => (
                <div key={lf.id} className="flex flex-wrap items-start gap-2">
                  <FormField
                    control={control}
                    name={`options.${index}.lines.${j}.ingredient_id`}
                    render={({ field }) => (
                      <FormItem className="min-w-48 flex-1">
                        <Combobox
                          options={ingredientOptions}
                          value={field.value || null}
                          onChange={(id) => {
                            field.onChange(id);
                            const unit = catalogById.get(id)?.unit;
                            if (unit) setValue(`options.${index}.lines.${j}.unit`, unit);
                          }}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={control}
                    name={`options.${index}.lines.${j}.quantity`}
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-1.5">
                          <FormControl>
                            <Input
                              type="number"
                              inputMode="decimal"
                              step="any"
                              min="0"
                              className="h-9 w-24 tabular"
                              aria-label={t("menu.groups.editor.amount", "Amount")}
                              {...field}
                              value={field.value as number | string}
                            />
                          </FormControl>
                          <span className="w-8 text-xs text-muted-foreground">{fmtUnit(watchedLines?.[j]?.unit)}</span>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("menu.groups.editor.removeLine", "Remove ingredient")}
                    onClick={() => lines.remove(j)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="ghost" size="sm" onClick={() => lines.append({ ingredient_id: "", quantity: "", unit: "g" })}>
                  <Plus className="size-4" /> {t("menu.groups.editor.addLine", "Add ingredient")}
                </Button>
                {cost != null ? (
                  <span className="text-xs text-muted-foreground tabular">
                    {t("menu.groups.editor.cost", "Cost")} {fmtMoney(cost.piastres)}
                    {cost.complete ? null : ` · ${t("menu.studio.recipe.incomplete", "Cost incomplete")}`}
                  </span>
                ) : null}
              </div>
            </div>
          </OptionSizeGrid>
        </div>
      ) : null}

      {stock && effect !== "swaps" ? (
        <FormField
          control={control}
          name={`options.${index}.removes_ingredient_id`}
          render={({ field }) => (
            <FormItem className="mt-2">
              <FormLabel className="text-xs text-muted-foreground">{t("menu.groups.editor.takesOut", "Takes out")}</FormLabel>
              <Combobox
                options={takesOutOptions}
                value={field.value || TAKES_NOTHING}
                onChange={(v) => field.onChange(v === TAKES_NOTHING ? "" : v)}
                aria-label={t("menu.groups.editor.takesOut", "Takes out")}
                className="sm:w-72"
              />
              <p className="text-xs text-muted-foreground">
                {t("menu.groups.editor.takesOutHelp", "Leaves this ingredient out of the drink's own recipe, e.g. Without cashews. Add-ons still deduct theirs.")}
              </p>
            </FormItem>
          )}
        />
      ) : null}
    </div>
  );
}
