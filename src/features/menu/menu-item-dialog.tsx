import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";
import { BookOpen, CupSoda, Plus, Ruler, Search, Trash2, X } from "lucide-react";
import { z } from "zod";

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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { BilingualField } from "@/components/app/bilingual-field";
import { ImageUploader, type UploadOutcome } from "@/components/app/image-uploader";
import { assetOf } from "@/components/app/asset-image";
import { CategoryDialog } from "./category-dialog";
import { PriceTaxHint } from "./price-tax-hint";
import {
  createMenuItem,
  listMenuItems,
  putModifierGroups,
  putSizeRecipe,
  putSizes,
  updateMenuItem,
  uploadMenuItemImage,
  useGetMenuItem,
  useGetStudio,
  useListAddonItems,
  useListCatalog,
  useListGroups,
} from "@/data/api/generated/api";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import type { AddonItem, Category, MenuItem } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { LOST_CREATE_SLACK_MS, findLostCreate } from "@/data/api/lost-create";
import { egpToPiastres, piastresToEgp } from "@/lib/format";
import { getTranslatedName } from "@/lib/translation";
import { PaidFeatureLock } from "@/components/app/paid-feature-lock";
import { useHasFeature } from "@/hooks/use-plan";
import { RecipeBuilder, type CleanRow, type RecipeRowInit } from "@/features/recipes/recipe-builder";
import { invalidateRecipes } from "@/features/recipes/util";
import { normalizeSource } from "./recipe/grid-model";
import { unitPrice } from "./pricing/unit-price";
import { ONE_SIZE, arOf, invalidateCatalog } from "./util";

interface Props {
  orgId: string;
  categories: Category[];
  item: MenuItem | null;
  defaultCategoryId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const humanizeAddonType = (type: string) => {
  const base = type.endsWith("_type") ? type.slice(0, -"_type".length) : type;
  return base.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
};

/** One opening's record of what a NEW item's save already wrote (sweep FDASH-W2-13). */
const newSaveProgress = (): { createdId: string | null; uploaded: File | null } => ({ createdId: null, uploaded: null });

/** A selection of add-on ids as one comparable value, order-free. */
const selectionKey = (ids: Iterable<string>) => [...ids].sort().join(",");

export function MenuItemDialog({ orgId, categories, item, defaultCategoryId, open, onOpenChange }: Props) {
  const { t, i18n } = useTranslation();
  const editing = !!item;
  const [newCategory, setNewCategory] = useState(false);
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const [recipeRows, setRecipeRows] = useState<CleanRow[]>([]);
  // One client_ref per new item across retries: a create whose answer never
  // came is that item, never a second one (sweep T4).
  const keys = useDialogAttemptKeys(open);
  // Per-item allowed addons state, and the selection the dialog opened with:
  // the item's group set is written only when the selection changed.
  const [allowedIds, setAllowedIds] = useState<Set<string>>(new Set());
  const [seededAllowed, setSeededAllowed] = useState("");
  const [addonSearch, setAddonSearch] = useState("");
  // What this opening's save already wrote: the item a NEW item's save created
  // and the picture it uploaded, so Save again after a later step failed
  // finishes that item instead of creating a second copy (sweep FDASH-W2-13).
  // A closure-held record from `useState`, as the group editor's.
  const [progress, setProgress] = useState(newSaveProgress);

  // Full item (sizes + recipes + allowed_addon_ids) for edit mode.
  const { data: liveItem } = useGetMenuItem(item?.id ?? "", { query: { enabled: open && !!item?.id } });
  // The recipe comes from the Studio aggregate: its lines carry the amount as typed
  // (before yield loss), which the save sends back so the server keeps the line.
  const { data: aggregate } = useGetStudio(item?.id ?? "", { query: { enabled: open && !!item?.id } });
  // Recipes cost stock: they belong to the paid plan's inventory. A Free shop
  // sees no recipe builder, reads no catalog and writes no recipe.
  const hasRecipes = useHasFeature("inventory");
  const catalog = useListCatalog(orgId, undefined, { query: { enabled: open && !!orgId && hasRecipes } });
  const { data: allAddons } = useListAddonItems({ org_id: orgId }, { query: { enabled: open && !!orgId } });
  // Reusable modifier groups — the allowlist picker writes group ATTACHMENTS
  // (unified model) keyed by each addon's type → its group.
  const { data: modifierGroups } = useListGroups({ org_id: orgId }, { query: { enabled: open && !!orgId } });

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().min(1, t("common.requiredField", "This field is required")),
        name_ar: z.string().optional(),
        description: z.string().optional(),
        description_ar: z.string().optional(),
        category_id: z.string().min(1, t("common.requiredField", "This field is required")),
        is_active: z.boolean(),
        // An item has no price of its own — price lives in sizes, and there is
        // always at least one. A simple item has exactly one, labelled
        // `one_size`, whose label the editor never shows.
        sizes: z
          .array(
            z.object({
              id: z.string().optional(),
              label: z.string().min(1, t("common.requiredField", "This field is required")),
              price_override: z.coerce.number<number>().min(0),
            }),
          )
          .min(1, t("menu.needsOneSize", "An item needs at least one price.")),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;

  const form = useForm<z.input<typeof schema>, unknown, Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", name_ar: "", description: "", description_ar: "", category_id: "", is_active: true, sizes: [{ label: ONE_SIZE, price_override: 0 }] },
  });
  const { fields: sizes, append, remove, replace } = useFieldArray({ control: form.control, name: "sizes" });

  // ── Recipe wiring (embedded builder, committed with the form) ──────────────
  // Only the size's own lines (legacy NULL source counts as own): base, rule and
  // linked lines belong to their base/rule, and the size-recipe PUT replaces only
  // own lines, so sending one back as own would detach it.
  const initialRecipeRows = useMemo<RecipeRowInit[]>(
    () => (aggregate?.sizes ?? []).flatMap((z) => z.recipe.filter((r) => normalizeSource(r.source) === "own").map((r) => ({
      size_label: z.label, org_ingredient_id: r.ingredient_id, ingredient_name: r.ingredient_name, ingredient_unit: r.unit, quantity_used: Number(r.usable_quantity ?? r.quantity),
    }))),
    [aggregate?.sizes],
  );
  const watchedSizes = form.watch("sizes") ?? [];
  const sizeLabels = watchedSizes.map((s) => s.label).filter(Boolean);
  const recipeSizes = Array.from(new Set([...(sizeLabels.length ? sizeLabels : ["one_size"]), ...initialRecipeRows.map((r) => r.size_label)]));
  const priceForSize = (size: string): number | null => {
    const toP = (v: unknown) => { const n = parseFloat(String(v ?? "")); return Number.isFinite(n) ? Math.round(n * 100) : null; };
    // The server's rule over the form's (active) sizes: a recipe size with no
    // row costs the item's lowest size, never an item-level number.
    return unitPrice(watchedSizes.map((s) => ({ label: s.label, price: toP(s.price_override), is_active: true })), size);
  };

  // A simple item: exactly one size, carrying the sentinel label. The editor
  // shows it as a single Price box with no label and no remove button.
  const singlePrice = watchedSizes.length === 1 && watchedSizes[0]?.label === ONE_SIZE;

  // Reset basics when opening.
  useEffect(() => {
    if (open) {
      setPendingImage(null);
      setPendingPreview(null);
      setAddonSearch("");
      setProgress(newSaveProgress());
      form.reset({
        name: item?.name ?? "",
        name_ar: arOf(item?.name_translations),
        description: item?.description ?? "",
        description_ar: arOf(item?.description_translations),
        category_id: item?.category_id ?? defaultCategoryId ?? "",
        is_active: item?.is_active ?? true,
        // New item: one price box. Editing: replaced when `liveItem` lands.
        sizes: item ? [] : [{ label: ONE_SIZE, price_override: 0 }],
      });
    }
  }, [open, item, defaultCategoryId, form]);

  // A new item starts with no add-ons picked (an edit seeds them below).
  useEffect(() => {
    if (open && !item) {
      setAllowedIds(new Set());
      setSeededAllowed("");
    }
  }, [open, item]);

  // Load sizes + allowed addon IDs once the full item arrives (edit).
  useEffect(() => {
    if (liveItem) {
      // `all_sizes` includes the synthetic `one_size` row that carries a simple
      // item's price; `sizes` deliberately hides it for old tills.
      const rows = liveItem.all_sizes ?? liveItem.sizes;
      // `replace`, not `setValue`: the rendered rows come from useFieldArray's
      // own state, which a plain setValue on the array name does not re-sync.
      replace(
        rows
          .filter((s) => s.is_active !== false)
          .map((s) => ({ id: s.id, label: s.label, price_override: piastresToEgp(s.price_override) })),
      );
      setAllowedIds(new Set(liveItem.allowed_addon_ids));
      setSeededAllowed(selectionKey(liveItem.allowed_addon_ids));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveItem]);

  // A create with no answer: when this attempt began, and Save held while the item is looked for.
  const attemptAt = useRef(0);
  const [looking, setLooking] = useState(false);
  const save = useMutation({
    mutationFn: async (v: Values) => {
      attemptAt.current = Date.now();
      const payload = {
        name: v.name,
        name_translations: v.name_ar ? { ar: v.name_ar } : undefined,
        description: v.description || null,
        description_translations: v.description_ar ? { ar: v.description_ar } : undefined,
        category_id: v.category_id,
      };
      // Price is NEVER sent on the item. On create the API still needs one
      // number, so it gets the item's "from" price — the lowest size — which is
      // exactly what the server would mirror anyway; `putSizes` below is what
      // actually establishes the prices.
      const fromPrice = Math.min(...v.sizes.map((s) => egpToPiastres(s.price_override)));
      // A new item an earlier attempt of this save created is updated with the
      // fields the create sent, never created again.
      const created = progress.createdId;
      const res = item
        ? await updateMenuItem(item.id, { ...payload, is_active: v.is_active })
        : created
          ? await updateMenuItem(created, payload)
          : await createMenuItem({ org_id: orgId, ...payload, base_price: fromPrice, client_ref: keys.keyFor({ orgId, ...payload, fromPrice }) });
      const itemId = item ? res.id : (created ?? res.id);
      if (!item) progress.createdId = itemId;

      // Sizes — one replace-set on the unified endpoint (the server upserts by
      // label and soft-deactivates removed sizes that have order history). The
      // returned Studio aggregate carries the size IDS the recipes need.
      const studio = await putSizes(itemId, {
        sizes: v.sizes.map((s, i) => ({
          label: s.label,
          price: egpToPiastres(s.price_override),
          sort: i,
          is_active: true,
        })),
      });

      // Recipe — replace-set per size on `recipe_lines` (id-keyed: only rows
      // linked to a catalog ingredient are writable; the builder always links).
      // Never while an existing item's recipe has not loaded: that would wipe it.
      for (const size of !hasRecipes || (item && !aggregate) ? [] : studio.sizes) {
        const lines = recipeRows
          .filter((r) => r.size_label === size.label && r.org_ingredient_id)
          .map((r) => ({
            ingredient_id: r.org_ingredient_id!,
            quantity: r.quantity_used,
            unit: r.ingredient_unit,
          }));
        await putSizeRecipe(size.id, { lines });
      }

      if (!item && pendingImage && progress.uploaded !== pendingImage) {
        await uploadMenuItemImage(itemId, { image: pendingImage });
        progress.uploaded = pendingImage;
      }

      // Offered add-ons — group ATTACHMENTS on the unified model: each selected
      // addon's type maps to its reusable group, the selection becoming that
      // attachment's `included_option_ids`. Written only when the selection
      // changed: an explicit empty set detaches every group (the item then
      // offers no add-ons), so an untouched picker must not send one, and a
      // resave must not reset what the Studio's Modifiers tab set up.
      const typeOf = new Map((allAddons ?? []).map((a) => [a.id, a.addon_type]));
      const groupByType = new Map(
        (modifierGroups ?? []).map((g) => [g.legacy_addon_type ?? g.name, g]),
      );
      const byType = new Map<string, string[]>();
      for (const id of allowedIds) {
        const ty = typeOf.get(id);
        if (!ty) continue;
        byType.set(ty, [...(byType.get(ty) ?? []), id]);
      }
      const groups = Array.from(byType.entries()).flatMap(([ty, ids], i) => {
        const g = groupByType.get(ty);
        return g ? [{ group_id: g.id, sort: i, included_option_ids: ids }] : [];
      });
      if (selectionKey(allowedIds) !== seededAllowed) {
        await putModifierGroups(itemId, { groups });
      }

      return res;
    },
    onSuccess: () => {
      toast.success(t("common.savedChanges", "Changes saved"));
      void invalidateCatalog();
      void invalidateRecipes();
      onOpenChange(false);
    },
    onError: async (e, v) => {
      toast.error(getErrorMessage(e));
      // The create itself got no answer: once the page is read again, the item this save made (its
      // name and category, created since the attempt began) is the one a retry finishes (FDASH-F2).
      if (item || progress.createdId) return;
      setLooking(true);
      try {
        const since = attemptAt.current - LOST_CREATE_SLACK_MS;
        const found = await findLostCreate(e, async () =>
          (await listMenuItems({ org_id: orgId, category_id: v.category_id }))
            .filter((i) => i.name === v.name && i.category_id === v.category_id && Date.parse(i.created_at) >= since)
            .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0],
        );
        if (found) {
          progress.createdId = found.id;
          toast.success(t("errors.saveFoundSaved", "It was saved."));
          save.mutate(v);
        }
      } finally {
        setLooking(false);
      }
    },
  });

  // Addon picker: group by type, filtered by search query.
  const addonGroups = useMemo(() => {
    const q = addonSearch.trim().toLowerCase();
    const list = (allAddons ?? []).filter((a) => !q || a.name.toLowerCase().includes(q));
    const byType = new Map<string, AddonItem[]>();
    for (const a of list) {
      const arr = byType.get(a.addon_type) ?? [];
      arr.push(a);
      byType.set(a.addon_type, arr);
    }
    return Array.from(byType.entries()).map(([type, items]) => ({ type, items }));
  }, [allAddons, addonSearch]);

  const selectedAddons = useMemo<AddonItem[]>(
    () => (allAddons ?? []).filter((a) => allowedIds.has(a.id)),
    [allAddons, allowedIds],
  );

  const toggleGroup = (items: AddonItem[]) => {
    const allSelected = items.every((a) => allowedIds.has(a.id));
    setAllowedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) items.forEach((a) => next.delete(a.id));
      else items.forEach((a) => next.add(a.id));
      return next;
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? t("menu.editItem", "Edit item") : t("menu.newItem", "New item")}</DialogTitle>
            <DialogDescription>{t("menu.itemDesc", "Define the product, price, image and sizes.")}</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
              <BilingualField control={form.control} enName="name" arName="name_ar" label={t("common.name", "Name")} />
              <BilingualField control={form.control} enName="description" arName="description_ar" label={t("common.description", "Description")} textarea />

              {/* No price field here on purpose: an item has no price of its
                  own. Price is entered below, per size. */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="category_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("common.category", "Category")}</FormLabel>
                      <div className="flex gap-2">
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger className="flex-1">
                              <SelectValue placeholder={t("menu.selectCategory", "Select category")} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                {getTranslatedName({ name: c.name, name_translations: c.name_translations }, i18n.language)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button type="button" variant="outline" size="icon" title={t("menu.newCategory", "New category")} onClick={() => setNewCategory(true)}>
                          <Plus className="size-4" />
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex items-end justify-between gap-4">
                <FormField
                  control={form.control}
                  name="is_active"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2 pb-2">
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="!mt-0">{t("common.active", "Active")}</FormLabel>
                    </FormItem>
                  )}
                />
              </div>

              {/* Image */}
              <div className="space-y-1.5">
                <p className="text-sm font-medium">{t("menu.itemImage", "Image")}</p>
                {item ? (
                  <ImageUploader
                    // `||`, not `??`: the detail read and the list row can
                    // disagree, and an empty string is not an image URL — it
                    // is a field that has been touched and left blank. `??`
                    // takes it as an answer and renders an empty box beside a
                    // row that clearly has a picture.
                    value={liveItem?.image_url || item.image_url}
                    asset={assetOf(liveItem) ?? assetOf(item)}
                    onUpload={async (file): Promise<UploadOutcome> => {
                      const res = await uploadMenuItemImage(item.id, { image: file });
                      void invalidateCatalog();
                      return res;
                    }}
                    onProcessed={() => void invalidateCatalog()}
                    onRemove={
                      liveItem?.image || item.image || liveItem?.image_url || item.image_url
                        ? async () => {
                            await updateMenuItem(item.id, { image_url: null });
                            void invalidateCatalog();
                          }
                        : undefined
                    }
                    hint={t("menu.imageHint", "PNG/JPG/WebP, up to 5 MB")}
                  />
                ) : (
                  <ImageUploader
                    value={pendingPreview}
                    onUpload={async (file) => {
                      if (pendingPreview) URL.revokeObjectURL(pendingPreview);
                      const url = URL.createObjectURL(file);
                      setPendingImage(file);
                      setPendingPreview(url);
                      return url;
                    }}
                    onRemove={
                      pendingPreview
                        ? () => {
                            URL.revokeObjectURL(pendingPreview);
                            setPendingImage(null);
                            setPendingPreview(null);
                          }
                        : undefined
                    }
                    hint={t("menu.imageAfterSave", "Uploads after the item is saved")}
                  />
                )}
              </div>

              {/* Price & sizes — the ONLY place a price is entered. */}
              <div className="flex items-center justify-between border-t pt-4">
                <div className="flex items-center gap-2">
                  <Ruler className="size-4 text-primary" />
                  <p className="text-sm font-semibold">
                    {singlePrice ? t("menu.priceSection", "Price") : t("menu.sizes", "Sizes")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // Leaving single-price mode: the sentinel label has to
                    // become a real one the customer sees, so clear it and let
                    // the person name both sizes.
                    if (singlePrice) form.setValue("sizes.0.label", "");
                    append({ label: "", price_override: 0 });
                  }}
                >
                  <Plus className="size-4" />
                  {t("menu.addSize", "Add size")}
                </Button>
              </div>
              {singlePrice ? (
                <div className="rounded-lg border bg-muted/20 p-3">
                  <FormField
                    control={form.control}
                    name="sizes.0.price_override"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">{t("common.price", "Price")} (EGP)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" min="0" {...field} />
                        </FormControl>
                        <PriceTaxHint />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <p className="mt-2 text-xs text-muted-foreground">
                    {t("menu.addSizeHint", "Add a size to charge different prices for different sizes.")}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {sizes.map((sz, idx) => (
                    <div key={sz.id} className="flex items-start gap-3 rounded-lg border bg-muted/20 p-3">
                      <FormField
                        control={form.control}
                        name={`sizes.${idx}.label`}
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel className="text-xs">{t("menu.sizeLabel", "Label")}</FormLabel>
                            <FormControl>
                              <Input placeholder="Large" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`sizes.${idx}.price_override`}
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel className="text-xs">{t("common.price", "Price")} (EGP)</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.01" min="0" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="mt-6 text-destructive"
                        aria-label={t("menu.removeSize", "Remove size")}
                        // The last size holds the item's price, so it stays.
                        disabled={sizes.length <= 1}
                        onClick={() => remove(idx)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Recipe (per-size ingredients): the paid plan's inventory, locked (not hidden) on Free */}
              <div className="border-t pt-4">
                <div className="mb-3 flex items-center gap-2">
                  <BookOpen className="size-4 text-primary" />
                  <p className="text-sm font-semibold">{t("menu.recipe", "Recipe")}</p>
                  <span className="text-xs text-muted-foreground">{t("menu.recipeHint", "What this item consumes, per size")}</span>
                </div>
                <PaidFeatureLock
                  feature="inventory"
                  layout="inline"
                  preview={
                    <div className="h-9 w-full rounded-md border bg-background px-3 py-2 text-sm text-muted-foreground">
                      {t("modeling.grid.addIngredient", "+ ingredient")}
                    </div>
                  }
                >
                <RecipeBuilder
                  orgId={orgId}
                  sizes={recipeSizes}
                  initialRows={initialRecipeRows}
                  catalog={catalog.data ?? []}
                  priceForSize={priceForSize}
                  deferred
                  onRowsChange={setRecipeRows}
                  allowCreateIngredient={false}
                />
                </PaidFeatureLock>
              </div>

              {/* Allowed addons */}
              <div className="border-t pt-4">
                <div className="mb-3 flex items-center gap-2">
                  <CupSoda className="size-4 text-primary" />
                  <p className="text-sm font-semibold">{t("menu.addons", "Addons")}</p>
                  <span className="text-xs text-muted-foreground">{t("menu.addonsHint", "Which addons customers can pick for this item")}</span>
                </div>

                {/* Selected addons as removable chips */}
                {selectedAddons.length > 0 ? (
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {selectedAddons.map((a) => (
                      <span
                        key={a.id}
                        className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-xs font-medium"
                      >
                        {a.name}
                        <button
                          type="button"
                          onClick={() => setAllowedIds((prev) => { const next = new Set(prev); next.delete(a.id); return next; })}
                          className="ms-0.5 text-muted-foreground hover:text-foreground"
                          aria-label={t("common.remove", "Remove")}
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mb-3 text-xs text-muted-foreground">
                    {t("menu.addonsEmpty", "No addons selected — the full org catalog applies.")}
                  </p>
                )}

                {/* Search + grouped picker */}
                <div className="rounded-lg border">
                  <div className="border-b p-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="search"
                        value={addonSearch}
                        onChange={(e) => setAddonSearch(e.target.value)}
                        placeholder={t("menu.searchAddons", "Search addons…")}
                        className="h-auto py-1.5 ps-8 pe-3 text-xs"
                      />
                    </div>
                  </div>

                  <div className="max-h-52 overflow-y-auto divide-y">
                    {addonGroups.length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted-foreground">
                        {t("menu.noAddonsMatch", "No addons match")}
                      </p>
                    ) : (
                      addonGroups.map(({ type, items }) => {
                        const allGroupSelected = items.every((a) => allowedIds.has(a.id));
                        return (
                          <div key={type}>
                            {/* Group header */}
                            <div className="flex items-center justify-between bg-muted/30 px-3 py-1.5">
                              <span className="text-xs font-semibold text-foreground">
                                {humanizeAddonType(type)}
                                <span className="ms-1.5 font-normal text-muted-foreground">({items.length})</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleGroup(items)}
                                className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 rounded"
                              >
                                {allGroupSelected
                                  ? t("common.deselectAll", "Deselect all")
                                  : t("common.selectAll", "Select all")}
                              </button>
                            </div>
                            {/* Group items */}
                            <div className="flex flex-wrap gap-1.5 p-2.5">
                              {items.map((a) => {
                                const active = allowedIds.has(a.id);
                                return (
                                  <button
                                    key={a.id}
                                    type="button"
                                    onClick={() =>
                                      setAllowedIds((prev) => {
                                        const next = new Set(prev);
                                        if (active) next.delete(a.id);
                                        else next.add(a.id);
                                        return next;
                                      })
                                    }
                                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${
                                      active
                                        ? "border-border bg-accent text-foreground"
                                        : "border-border/70 text-muted-foreground hover:border-border hover:text-foreground"
                                    }`}
                                  >
                                    {a.name}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  {t("common.cancel", "Cancel")}
                </Button>
                <Button type="submit" loading={save.isPending || looking}>
                  {t("common.save", "Save")}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {newCategory ? (
        <CategoryDialog
          orgId={orgId}
          category={null}
          open={newCategory}
          onOpenChange={setNewCategory}
          onCreated={(cat) => form.setValue("category_id", cat.id, { shouldValidate: true })}
        />
      ) : null}
    </>
  );
}
