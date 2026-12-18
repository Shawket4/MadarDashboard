import { keepScope } from "@/data/scope/list-search";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { Link } from "@/components/app/link";
import { toast } from "@/components/ui/toast";
import { useQueries } from "@tanstack/react-query";
import { ArrowRight, Copy } from "lucide-react";

import { Page, PageHeader } from "@/components/app/page";
import { assetOf } from "@/components/app/asset-image";
import { StatusPill } from "@/components/app/status-pill";
import { ErrorState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/components/app/confirm-dialog";
import {
  duplicateItem,
  getGetMenuItemQueryOptions,
  putItemOptions,
  putModifierGroups,
  putRecipeSteps,
  putSizeRecipe,
  putSizes,
  updateMenuItem,
  uploadMenuItemImage,
  useGetStudio,
  useListCatalog,
  getGetRecipeLinkQueryKey,
  useGetRecipeLink,
  useListBases,
  useListStepPresets,
} from "@/data/api/generated/api";
import type { ItemOptionInput, StudioAggregate } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { queryClient } from "@/data/api/query";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";

import { egpToPiastres } from "@/lib/format";
import { Presence, useShake } from "@/lib/motion";
import { getTranslatedName } from "@/lib/translation";
import { useOrgId } from "@/hooks/use-org-id";
import { invalidateCatalog } from "../util";
import {
  EMPTY_PRISTINE,
  invalidateIngredientCosts,
  invalidateStudio,
  itemSig,
  modifiersSig,
  optionsSig,
  recipeSig,
  stepsSig,
  toStepDrafts,
  sizesSig,
  toAttachDrafts,
  toItemValues,
  toOptionRows,
  toSizeBlocks,
  type AttachDraft,
  type ItemDraftValues,
  type OptionRowDraft,
  type PristineSigs,
  type SizeBlockDraft,
  type StepDraft,
} from "./util";
import { PaidFeatureLock } from "@/components/app/paid-feature-lock";
import { useHasFeature } from "@/hooks/use-plan";
import { SectionItem } from "./section-item";
import { RecipeGrid } from "../recipe/recipe-grid";
import { BasePicker } from "../recipe/base-picker";
import { RecipeLinkBar } from "../recipe/recipe-link-bar";
import { ownPayload, type SwapGroupInfo } from "../recipe/grid-model";
import { SectionSteps } from "./section-steps";
import { SectionModifiers } from "./section-modifiers";
import { SectionOptions } from "./section-options";
import { PreviewPanel } from "./preview/preview-panel";
import { SectionMeal } from "./section-meal";
import { isPickable } from "@/features/inventory/archive";

// NOTE: the route file is `items_.$itemId.tsx` (trailing underscore = un-nested
// from the items LIST route), so the route id carries the underscore too.
const routeApi = getRouteApi("/_app/menu/items_/$itemId");

/** Old `?tab=` deep links → section anchors. `availability` (and anything else
 * without a section) lands on the header, whose pricing link is its new home. */
const TAB_TO_SECTION: Record<string, string> = {
  basics: "item",
  sizes: "sizes",
  recipe: "sizes",
  steps: "steps",
  modifiers: "modifiers",
  options: "options",
};

const EMPTY_ITEM: ItemDraftValues = {
  name: "",
  name_ar: "",
  description: "",
  description_ar: "",
  category_id: "",
  is_active: true,
};

/**
 * Menu Studio — ONE scrollable editor for a menu item (item · sizes+recipes ·
 * modifiers · item-only options) with a single dirty store and ONE batched save.
 * Branch/channel pricing & availability live exclusively on /menu/pricing; the
 * header links there instead of duplicating that data here.
 *
 * Save orchestration (sequential, order matters — see save()):
 *   validate → updateMenuItem (+image) → putSizes → putSizeRecipe per dirty/new
 *   size → putModifierGroups → putItemOptions → invalidate + one toast.
 * Each section's pristine signature is re-baselined only after ITS step succeeds;
 * a failing step toasts which section failed and stops — earlier writes stand
 * (idempotent replace-sets) and retrying Save re-runs only what's still dirty.
 */
/**
 * The whole Studio is shown on every plan. Its recipe parts (ingredients, costs,
 * bases, preparation steps, stock deductions) are the paid plan's inventory: on
 * Free they are visible but locked (`PaidFeatureLock`), and their endpoints are
 * never called. Sizes, prices, modifiers, translations and combos work as ever.
 */
export function MenuStudioPage() {
  return <MenuStudio />;
}

function MenuStudio() {
  const hasRecipes = useHasFeature("inventory");
  const { t, i18n } = useTranslation();
  // Steps (and their per-drink notes) are part of the recipe: recipes.edit.
  const canEditSteps = useAuthz().can(Cap.recipesEdit);
  // Item-only options save through PUT /menu-items/{id}/options: menu.items.edit.
  const canEditOptions = useAuthz().can(Cap.menuItemsEdit);
  const { itemId } = routeApi.useParams();
  const { tab } = routeApi.useSearch();
  const navigate = useNavigate();
  const orgId = useOrgId();
  const confirm = useConfirm();

  const studioQ = useGetStudio(itemId, { query: { enabled: !!itemId } });
  const studio = studioQ.data;
  // The step library, to tell a preset step's own note from the library's (toStepDrafts).
  const presetsQ = useListStepPresets({ query: { enabled: hasRecipes } });
  const presets = useMemo(() => presetsQ.data ?? [], [presetsQ.data]);

  // Org ingredient catalog — shared by the sizes (recipe) and options sections.
  const catalogQ = useListCatalog(orgId ?? "", undefined, { query: { enabled: !!orgId && hasRecipes } });
  // Stable identity: `data ?? []` mints a fresh [] every render,
  // invalidating every useMemo keyed on it (react-hooks v7 catch).
  const catalog = useMemo(() => catalogQ.data ?? [], [catalogQ.data]);
  const catalogById = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);
  const ingredientOptions = useMemo(
    () =>
      // Archived/inactive ones stay (hidden) so a saved line keeps its name.
      catalog.map((c) => ({ value: c.id, label: c.name, hint: t(`units.${c.unit}`, c.unit), keywords: c.category_name, hidden: !isPickable(c) })),
    [catalog, t],
  );

  // ── Draft state (the single dirty store) ────────────────────────────────────
  const form = useForm<ItemDraftValues>({ defaultValues: EMPTY_ITEM });
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const [imageRemoved, setImageRemoved] = useState(false);
  const [blocks, setBlocks] = useState<SizeBlockDraft[]>([]);
  const [attached, setAttached] = useState<AttachDraft[]>([]);
  const [modifiersInvalid, setModifiersInvalid] = useState(false);
  const [rows, setRows] = useState<OptionRowDraft[]>([]);
  const [steps, setSteps] = useState<StepDraft[]>([]);
  const [pristine, setPristine] = useState<PristineSigs>(EMPTY_PRISTINE);
  const [saving, setSaving] = useState(false);
  const authz = useAuthz();
  const canPreview = authz.can(Cap.menuItemsRead);

  // ── Modeling (bases · linked copies · swappable families) ───────────────────
    const sourceItemId = studio?.recipe_source_item_id ?? null;
  const linkedCopyIds = useMemo(() => studio?.linked_copy_ids ?? [], [studio]);
  const basesQ = useListBases({ query: { enabled: !!studio && hasRecipes } });
  const bases = useMemo(() => basesQ.data ?? [], [basesQ.data]);
  const baseNames = useMemo(() => new Map(bases.map((b) => [b.id, b.name])), [bases]);
  const linkQ = useGetRecipeLink(itemId, { query: { enabled: !!itemId && (!!sourceItemId || linkedCopyIds.length > 0) } });
  const copyItemQs = useQueries({
    queries: linkedCopyIds.map((id) => getGetMenuItemQueryOptions(id)),
  });
  const copyNames = new Map(linkedCopyIds.map((id, i) => [id, copyItemQs[i]?.data?.name]));
  const swapGroups = useMemo<SwapGroupInfo[]>(
    () =>
      (studio?.modifier_groups ?? []).map((g) => ({
        name: g.name,
        ingredientIds: g.options.flatMap((o) => [
          ...o.recipe.map((r) => r.ingredient_id),
          ...(o.replaces_ingredient_id ? [o.replaces_ingredient_id] : []),
        ]),
      })),
    [studio],
  );
  // The SAVED sizes, in menu order: a dose's starting amount is kept per saved size label.
  const savedSizes = useMemo(
    () => [...(studio?.sizes ?? [])].filter((s) => s.is_active).sort((a, b) => a.sort - b.sort).map((s) => s.label),
    [studio],
  );
  const followsName = sourceItemId ? (linkQ.data?.recipe_source_item_name ?? "…") : null;

  // Local object-URL preview for a staged (not yet uploaded) image file.
  const previewUrl = useMemo(() => (pendingImage ? URL.createObjectURL(pendingImage) : null), [pendingImage]);
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl]);

  // ── Dirty flags (signature vs pristine, per section) ────────────────────────
  const itemValues = form.watch();
  const itemFieldsDirty = !!studio && itemSig(itemValues) !== pristine.item;
  const imageDirty = pendingImage !== null || imageRemoved;
  const itemDirty = !!studio && (itemFieldsDirty || imageDirty);
  const sizesDirty = !!studio && sizesSig(blocks) !== pristine.sizes;
  const recipeDirtyKeys = useMemo(() => {
    const dirty = new Set<string>();
    for (const b of blocks) {
      const base = pristine.recipes[b.key];
      if (base === undefined || recipeSig(b.lines) !== base) dirty.add(b.key);
    }
    return dirty;
  }, [blocks, pristine.recipes]);
  const anyRecipeDirty = recipeDirtyKeys.size > 0;
  const modifiersDirty = !!studio && modifiersSig(attached) !== pristine.modifiers;
  const optionsDirty = !!studio && optionsSig(rows) !== pristine.options;
  const stepsDirty = !!studio && stepsSig(steps) !== pristine.steps;
  const sizesSectionDirty = sizesDirty || anyRecipeDirty;
  const dirtyCount =
    (itemDirty ? 1 : 0) +
    (sizesSectionDirty ? 1 : 0) +
    (stepsDirty ? 1 : 0) +
    (modifiersDirty ? 1 : 0) +
    (optionsDirty ? 1 : 0);

  // ── Seeding from the server aggregate ───────────────────────────────────────
  // Re-seed whenever the aggregate refetches, but never clobber a dirty section
  // (mid-edit refetches happen — e.g. an inline ingredient-cost fix). `force`
  // overrides for Discard and when the route's item changes.
  const dirtyRef = useRef({
    item: false,
    image: false,
    sizes: false,
    steps: false,
    modifiers: false,
    options: false,
  });
  dirtyRef.current = {
    item: itemFieldsDirty,
    image: imageDirty,
    sizes: sizesDirty || anyRecipeDirty,
    steps: stepsDirty,
    modifiers: modifiersDirty,
    options: optionsDirty,
  };

  const seedFrom = useCallback(
    (s: StudioAggregate, force: boolean) => {
      const d = dirtyRef.current;
      const seedItem = force || !d.item;
      const seedSizes = force || !d.sizes;
      const seedSteps = force || !d.steps;
      const seedModifiers = force || !d.modifiers;
      const seedOptions = force || !d.options;

      const itemV = toItemValues(s);
      const sizeBlocks = toSizeBlocks(s);
      const stepDrafts = toStepDrafts(s, presets);
      const attachDrafts = toAttachDrafts(s);
      const optionRows = toOptionRows(s);

      if (seedItem) form.reset(itemV);
      if (force || !d.image) {
        setPendingImage(null);
        setImageRemoved(false);
      }
      if (seedSizes) setBlocks(sizeBlocks);
      if (seedSteps) setSteps(stepDrafts);
      if (seedModifiers) setAttached(attachDrafts);
      if (seedOptions) setRows(optionRows);

      setPristine((prev) => {
        const next: PristineSigs = { ...prev, recipes: { ...prev.recipes } };
        if (seedItem) next.item = itemSig(itemV);
        if (seedSizes) {
          next.sizes = sizesSig(sizeBlocks);
          next.recipes = Object.fromEntries(sizeBlocks.map((b) => [b.key, recipeSig(b.lines)]));
        }
        if (seedSteps) next.steps = stepsSig(stepDrafts);
        if (seedModifiers) next.modifiers = modifiersSig(attachDrafts);
        if (seedOptions) next.options = optionsSig(optionRows);
        return next;
      });
    },
    // A library that answers after the item re-seeds the untouched steps.
    [form, presets],
  );

  const seededForRef = useRef<string | null>(null);
  useEffect(() => {
    if (!studio) return;
    const force = seededForRef.current !== studio.id;
    seedFrom(studio, force);
    seededForRef.current = studio.id;
  }, [studio, seedFrom]);

  // ── Unsaved-changes guard (browser/tab close) ───────────────────────────────
  const anyDirty = dirtyCount > 0;
  // The save bar rises in with the first change and leaves once saved; a
  // refused save shakes its button. It keeps its last count while leaving.
  const [barCount, setBarCount] = useState(dirtyCount);
  if (dirtyCount > 0 && dirtyCount !== barCount) setBarCount(dirtyCount);
  const saveRef = useRef<HTMLButtonElement>(null);
  const [refused, setRefused] = useState(0);
  useShake(saveRef, refused);
  useEffect(() => {
    if (!anyDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [anyDirty]);

  // ── Old `?tab=` deep links → scroll to the mapped section once loaded ───────
  const scrolledRef = useRef(false);
  useEffect(() => {
    scrolledRef.current = false;
  }, [itemId]);
  useEffect(() => {
    if (!studio || scrolledRef.current) return;
    scrolledRef.current = true;
    const section = tab ? TAB_TO_SECTION[tab] : undefined;
    if (!section) return;
    requestAnimationFrame(() => {
      document.getElementById(`studio-section-${section}`)?.scrollIntoView({ block: "start" });
    });
  }, [studio, tab]);

  // ── Actions ─────────────────────────────────────────────────────────────────
  // Back to the list as it was left: the list restores its own filters
  // (features/menu/search.ts); only the scope rides along, never `?tab=`.
  const backTo = { to: "/menu/items", search: keepScope };
  const goBack = () => void navigate({ ...backTo, search: keepScope as never });

  const onDuplicate = async () => {
    const ok = await confirm({
      title: t("menu.studio.duplicateTitle", "Duplicate this item?"),
      description: t(
        "menu.studio.duplicateDesc",
        "Creates a new item with the same sizes, recipes, modifiers, options and overrides. The copy has no order history.",
      ),
      confirmLabel: t("menu.grid.duplicate", "Duplicate"),
    });
    if (!ok) return;
    try {
      const created = await duplicateItem(itemId);
      const newId = (created as { id?: string }).id;
      toast.success(t("menu.studio.duplicated", "Item duplicated"));
      if (newId) void navigate({ to: "/menu/items/$itemId", params: { itemId: newId }, search: keepScope as never });
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const discard = () => {
    if (studio) seedFrom(studio, true);
  };

  // ── The single batched save ─────────────────────────────────────────────────
  const save = async () => {
    if (!studio || saving) return;
    const v = form.getValues();

    // 1 · Validate — toast the first violation and abort.
    if (!v.name.trim()) {
      toast.error(t("menu.studio.validate.nameRequired", "Item name is required"));
      return;
    }
    const seenLabels = new Set<string>();
    for (const b of blocks) {
      const label = b.label.trim();
      if (!label) {
        toast.error(t("menu.studio.validate.sizeLabel", "Every size needs a label"));
        return;
      }
      if (seenLabels.has(label)) {
        toast.error(t("menu.studio.validate.sizeLabelDup", 'Size labels must be unique — "{{label}}" repeats', { label }));
        return;
      }
      seenLabels.add(label);
      const p = parseFloat(b.price);
      if (!Number.isFinite(p) || p < 0) {
        toast.error(t("menu.studio.validate.priceFor", 'Enter a valid price for "{{name}}"', { name: label }));
        return;
      }
    }
    for (const s of steps) {
      if (s.kind === "custom" && !s.title.trim() && !s.title_ar.trim()) {
        toast.error(t("menu.studio.validate.stepName", "Every written step needs a name"));
        return;
      }
    }
    for (const r of rows) {
      if (!r.name.trim()) {
        toast.error(t("menu.studio.validate.optionName", "Every option needs a name"));
        return;
      }
      const p = parseFloat(r.price);
      if (!Number.isFinite(p) || p < 0) {
        toast.error(t("menu.studio.validate.priceFor", 'Enter a valid price for "{{name}}"', { name: r.name.trim() }));
        return;
      }
    }

    const fail = (section: string, e: unknown) =>
      toast.error(
        t("menu.studio.saveFailedIn", "Couldn't save {{section}}: {{error}}", {
          section,
          error: getErrorMessage(e),
        }),
      );

    setSaving(true);
    try {
      // 2 · Item details (+ staged image upload / removal).
      if (itemDirty) {
        try {
          if (itemFieldsDirty || imageRemoved) {
            await updateMenuItem(itemId, {
              name: v.name,
              name_translations: v.name_ar ? { ar: v.name_ar } : {},
              description: v.description || null,
              description_translations: v.description_ar ? { ar: v.description_ar } : {},
              category_id: v.category_id || null,
              is_active: v.is_active,
              ...(imageRemoved ? { image_url: null } : {}),
            });
          }
          if (pendingImage) await uploadMenuItemImage(itemId, { image: pendingImage });
        } catch (e) {
          fail(t("menu.studio.basics.title", "Item details"), e);
          return;
        }
        setPristine((p) => ({ ...p, item: itemSig(v) }));
        setPendingImage(null);
        setImageRemoved(false);
      }

      // 3 · Sizes — replace-set. Runs when sizes OR any recipe is dirty, because
      // the fresh aggregate it returns is the only source of size ids for step 4.
      if (sizesDirty || anyRecipeDirty) {
        let agg: StudioAggregate;
        try {
          agg = await putSizes(itemId, {
            sizes: blocks.map((b, i) => ({
              label: b.label.trim(),
              price: egpToPiastres(parseFloat(b.price)),
              sort: i,
              is_active: true,
            })),
          });
        } catch (e) {
          fail(t("menu.studio.sections.sizesTitle", "Sizes, price & recipe"), e);
          return;
        }
        const idByLabel = new Map(agg.sizes.map((s) => [s.label, s.id]));
        // The columns now on another row than before this save: new ones, and
        // renamed ones (`putSizes` upserts by label, so a renamed size, or one
        // renamed back, is a NEW row with no recipe and the row it held is gone
        // or deactivated).
        const moved = new Set(
          blocks.filter((b) => {
            const id = idByLabel.get(b.label.trim());
            return !!id && id !== b.id;
          }).map((b) => b.key),
        );
        // A moved column's recipe is unsaved until its write lands, so a failed
        // write leaves the page with it to save (review S1). A linked copy's
        // recipe is its source's.
        setPristine((p) => ({
          ...p,
          sizes: sizesSig(blocks),
          recipes: sourceItemId
            ? p.recipes
            : Object.fromEntries(Object.entries(p.recipes).filter(([k]) => !moved.has(k))),
        }));
        // Adopt the server ids locally so a later retry writes to the row the
        // server holds now.
        setBlocks((prev) =>
          prev.map((b) => {
            const id = idByLabel.get(b.label.trim());
            return id && id !== b.id ? { ...b, id } : b;
          }),
        );

        // 4 · Recipes — one replace-set per changed column and per column now on
        // another row (sweep WEB-16; review S1: decided by the row, not by the
        // label it was seeded with, so renaming back writes too).
        for (const b of hasRecipes ? blocks : []) {
          if (!moved.has(b.key) && !recipeDirtyKeys.has(b.key)) continue;
          const sizeId = idByLabel.get(b.label.trim());
          if (!sizeId) continue;
          // A linked copy's recipe is owned by its source (the server 409s).
          if (sourceItemId) continue;
          // Only own lines: base / rule / linked lines are expanded server-side.
          const lines = ownPayload(b.lines);
          try {
            await putSizeRecipe(sizeId, { lines });
          } catch (e) {
            fail(t("menu.studio.sectionRecipeFor", 'the recipe for "{{label}}"', { label: b.label.trim() }), e);
            return;
          }
          setPristine((p) => ({ ...p, recipes: { ...p.recipes, [b.key]: recipeSig(b.lines) } }));
        }
      }

      // 5 · Steps — replace-set in current order. A preset step sends only its
      // slug; the library owns its name, so nothing here can drift from it.
      if (stepsDirty && canEditSteps && hasRecipes) {
        try {
          await putRecipeSteps(itemId, {
            steps: steps.map((s) =>
              s.kind === "preset"
                ? {
                    kind: "preset",
                    preset_slug: s.preset_slug,
                    note: s.note.trim() || null,
                    note_ar: s.note_ar.trim() || null,
                  }
                : {
                    kind: "custom",
                    title: s.title.trim() || null,
                    title_ar: s.title_ar.trim() || null,
                    note: s.note.trim() || null,
                    note_ar: s.note_ar.trim() || null,
                  },
            ),
          });
        } catch (e) {
          fail(t("menu.studio.sectionSteps", "the steps"), e);
          return;
        }
        setPristine((p) => ({ ...p, steps: stepsSig(steps) }));
      }

      // 6 · Modifier attachments — replace-set in current order.
      if (modifiersDirty) {
        try {
          await putModifierGroups(itemId, {
            groups: attached.map((a, i) => ({
              group_id: a.group_id,
              sort: i,
              min_override: a.min,
              max_override: a.max,
              is_required_override: a.is_required,
              included_option_ids: a.included_option_ids,
            })),
          });
        } catch (e) {
          fail(t("menu.studio.tabs.modifiers", "Modifiers"), e);
          return;
        }
        setPristine((p) => ({ ...p, modifiers: modifiersSig(attached) }));
      }

      // 7 · Item-only options — replace-set.
      if (optionsDirty && canEditOptions) {
        const options: ItemOptionInput[] = rows.map((r) => {
          const qty = parseFloat(r.quantity);
          const hasRecipe = !!r.ingredient_id && Number.isFinite(qty);
          return {
            id: r.id ?? undefined,
            name: r.name.trim(),
            price: egpToPiastres(parseFloat(r.price)),
            is_active: r.is_active,
            recipe: hasRecipe ? [{ ingredient_id: r.ingredient_id, quantity: qty, unit: r.unit }] : null,
          };
        });
        try {
          await putItemOptions(itemId, { options });
        } catch (e) {
          fail(t("menu.studio.tabs.options", "Options"), e);
          return;
        }
        setPristine((p) => ({ ...p, options: optionsSig(rows) }));
      }

      // 8 · Refresh + one toast. The refetch re-seeds the pristine state.
      invalidateStudio(itemId);
      void invalidateCatalog();
      toast.success(t("common.savedChanges", "Changes saved"));
      return true;
    } finally {
      setSaving(false);
    }
  };

  const onCostFixed = useCallback(() => invalidateIngredientCosts(orgId, itemId), [orgId, itemId]);

  // ── Loading / error states ──────────────────────────────────────────────────
  if (studioQ.isLoading) {
    return (
      <Page width="reading">
        <PageHeader
          back={{ onClick: goBack, prefetch: backTo }}
          title={<Skeleton className="h-7 w-56" />}
        />
        <div className="space-y-8">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      </Page>
    );
  }

  if (studioQ.isError || !studio) {
    return (
      <Page width="reading">
        <PageHeader back={{ onClick: goBack, prefetch: backTo }} title={t("menu.studio.itemTitle", "Menu item")} />
        <ErrorState
          title={t("menu.studio.loadError", "Could not load this item")}
          message={studioQ.error ? getErrorMessage(studioQ.error) : undefined}
          onRetry={() => void studioQ.refetch()}
          retrying={studioQ.isFetching}
        />
      </Page>
    );
  }

  const name = getTranslatedName({ name: studio.name, name_translations: studio.name_translations }, i18n.language);
  const studioAsset = assetOf(studio);
  const imageUrl = previewUrl ?? (imageRemoved ? null : (studio.image_url ?? null));
  const hasRemovableImage = !!previewUrl || (!!(studioAsset || studio.image_url) && !imageRemoved);

  return (
    <Page width="reading" className="space-y-0">
      <PageHeader
        back={{ onClick: goBack, prefetch: backTo }}
        title={name || t("menu.studio.untitled", "Untitled item")}
        subtitle={
          !studio.is_active ? (
            <span className="mt-1 flex flex-wrap items-center gap-2">
              <StatusPill tone="neutral" size="sm">{t("common.inactive", "Inactive")}</StatusPill>
            </span>
          ) : undefined
        }
        actions={
          <>
            <Button asChild variant="ghost" size="sm">
              <Link to="/menu/pricing" search={(prev: Record<string, unknown>) => ({ ...prev })}>
                {t("menu.studio.pricingLink", "Branch & channel pricing")}
                <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => void onDuplicate()}>
              <Copy className="size-4" /> {t("menu.grid.duplicate", "Duplicate")}
            </Button>
          </>
        }
      />

      {/* ── Sections ── */}
      <div className="divide-y divide-border pb-16">
        <SectionShell
          id="studio-section-item"
          title={t("menu.studio.basics.title", "Item details")}
          description={t("menu.studio.basics.desc", "The name, description and category customers see.")}
          dirty={itemDirty}
        >
          <SectionItem
            form={form}
            orgId={orgId}
            imageUrl={imageUrl}
            imageAsset={previewUrl ? null : imageRemoved ? null : studioAsset}
            onPickImage={(file) => {
              setPendingImage(file);
              setImageRemoved(false);
            }}
            onRemoveImage={
              hasRemovableImage
                ? () => {
                    if (pendingImage) setPendingImage(null);
                    else setImageRemoved(true);
                  }
                : undefined
            }
          />
        </SectionShell>

        <SectionShell
          id="studio-section-sizes"
          title={t("menu.studio.sections.sizesTitle", "Sizes, price & recipe")}
          description={t(
            "menu.studio.sections.sizesDesc",
            "Each size has its own price and recipe. Costs update as you type.",
          )}
          dirty={sizesSectionDirty}
        >
          <RecipeGrid
            blocks={blocks}
            setBlocks={setBlocks}
            recipeDirtyKeys={recipeDirtyKeys}
            catalogById={catalogById}
            ingredientOptions={ingredientOptions}
            orgId={orgId}
            onCostFixed={onCostFixed}
            swapGroups={swapGroups}
            baseNames={baseNames}
            followsName={followsName}
            toolbar={
              hasRecipes ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                {!sourceItemId ? (
                  <BasePicker
                    sizes={blocks.filter((b) => !!b.id).map((b) => ({ id: b.id!, baseId: b.baseId ?? null }))}
                    bases={bases}
                    disabled={sizesSectionDirty}
                    onChanged={() => invalidateStudio(itemId)}
                  />
                ) : (
                  <span />
                )}
                <RecipeLinkBar
                  itemId={itemId}
                  sourceItemId={sourceItemId}
                  linkedCopyIds={linkedCopyIds}
                  link={linkQ.data}
                  nameOf={(id) => copyNames.get(id)}
                  onChanged={() => {
                    invalidateStudio(itemId);
                    void queryClient.invalidateQueries({ queryKey: getGetRecipeLinkQueryKey(itemId) });
                  }}
                />
              </div>
              ) : null
            }
          />
        </SectionShell>

        <SectionShell
          id="studio-section-steps"
          title={t("menu.studio.sections.stepsTitle", "How it's made")}
          description={t(
            "menu.studio.sections.stepsDesc",
            "The order of preparation, shown on the till. Pick from the library or write your own; amounts stay in the recipe above.",
          )}
          dirty={stepsDirty}
        >
          <PaidFeatureLock
            feature="inventory"
            title={t("menu.studio.sections.stepsTitle", "How it's made")}
            preview={<StepsPreview />}
          >
            <SectionSteps steps={steps} setSteps={setSteps} readOnly={!canEditSteps} />
          </PaidFeatureLock>
        </SectionShell>

        <SectionShell
          id="studio-section-modifiers"
          title={t("menu.studio.tabs.modifiers", "Modifiers")}
          description={t(
            "menu.studio.modifiers.desc",
            "Attach reusable modifier groups. Pick which options are offered and set the rules per item.",
          )}
          dirty={modifiersDirty}
        >
          <SectionModifiers orgId={orgId} itemId={itemId} attached={attached} setAttached={setAttached} sizes={savedSizes} onBoundsInvalid={setModifiersInvalid} />
        </SectionShell>

        <SectionShell
          id="studio-section-options"
          title={t("menu.studio.tabs.options", "Options")}
          description={t(
            "menu.studio.options.desc",
            "Priced add-ons private to this item. Each can optionally deduct an ingredient when chosen.",
          )}
          dirty={optionsDirty}
        >
          <SectionOptions
            rows={rows}
            setRows={setRows}
            catalogById={catalogById}
            ingredientOptions={ingredientOptions}
            readOnly={!canEditOptions}
          />
        </SectionShell>

        <SectionShell
          id="studio-section-meal"
          title={t("combos.meal.title", "Make it a meal")}
          description={t(
            "combos.meal.desc",
            "Offer this item as a combo on the till: the customer taps \"Make it a meal\" and the item fills its slot.",
          )}
          dirty={false}
        >
          <SectionMeal itemId={itemId} categoryId={studio.category_id ?? null} />
        </SectionShell>

        {canPreview ? (
          <SectionShell
            id="studio-section-preview"
            title={t("modeling.preview.title", "Preview: what the POS shows and deducts")}
            description={t(
              "modeling.preview.desc",
              "A dry run of the saved item on the server: pick a size and choices to see the price, the deductions and any issues. Save to refresh it with your edits.",
            )}
            dirty={false}
          >
            <PreviewPanel studio={studio} />
          </SectionShell>
        ) : null}
      </div>

      {/* ── Sticky save bar — only while there are unsaved changes ── */}
      <Presence show={dirtyCount > 0}>
        <div className="pointer-events-none sticky bottom-4 z-30 flex justify-center">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full border bg-card/95 px-4 py-2 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-card/80">
            <span className="text-sm font-medium tabular-nums">
              {t("menu.studio.unsavedN", "{{count}} unsaved changes", { count: barCount })}
            </span>
            <Button variant="ghost" size="sm" onClick={discard} disabled={saving}>
              {t("menu.studio.discard", "Discard")}
            </Button>
            <Button ref={saveRef} size="sm" onClick={() => void save().then((ok) => {
              if (!ok) setRefused((n) => n + 1);
            })} loading={saving} disabled={saving || modifiersInvalid}>
              {t("common.save", "Save")}
            </Button>
          </div>
        </div>
      </Presence>
    </Page>
  );
}

/** One editor section: anchor target + quiet heading (with a dirty dot) + body.
 * Flat on the page surface — no card chrome. */
function SectionShell({
  id,
  title,
  description,
  dirty,
  children,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  dirty: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <section id={id} className="scroll-mt-20 py-8 first:pt-6">
      <header className="mb-4 space-y-0.5">
        <h2 className="flex items-center gap-2 text-base font-semibold tracking-[-0.005em]">
          {title}
          {dirty ? (
            <StatusPill tone="warning" size="sm">{t("menu.studio.unsaved", "Unsaved")}</StatusPill>
          ) : null}
        </h2>
        {description ? <p className="max-w-prose text-sm text-muted-foreground">{description}</p> : null}
      </header>
      {children}
    </section>
  );
}

/** What a Free shop sees of the preparation steps: the shape of the thing, nothing to act on. */
function StepsPreview() {
  const { t } = useTranslation();
  const demo = [
    t("menu.studio.stepsPreview.1", "Grind and dose"),
    t("menu.studio.stepsPreview.2", "Brew"),
    t("menu.studio.stepsPreview.3", "Steam the milk and pour"),
  ];
  return (
    <ol className="space-y-2">
      {demo.map((label, i) => (
        <li key={label} className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm">
          <span className="grid size-6 place-items-center rounded-full bg-muted text-xs tabular-nums">{i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}
