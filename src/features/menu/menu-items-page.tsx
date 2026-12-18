import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ChefHat, Copy, CupSoda, Pencil, Store, Tag, Trash2, UtensilsCrossed } from "lucide-react";
import { toast } from "@/components/ui/toast";

import { Page, PageHeader } from "@/components/app/page";
import { SegmentedControl } from "@/components/app/segmented-control";
import { EmptyState } from "@/components/app/empty-state";
import { useConfirm } from "@/components/app/confirm-dialog";
import { EditableCardGrid, type EditableField } from "@/components/app/editable-cards";
import { ExportButton } from "@/components/app/export-button";
import type { ExportPick } from "@/lib/export-format";
import { ClearFiltersButton } from "@/components/app/clear-filters-button";
import { AddonCostCell, ItemSizePrices } from "@/components/app/cost-cells";
import { AssetImage, assetOf } from "@/components/app/asset-image";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { CategoryDialog } from "./category-dialog";
import { CategoryPicture } from "./category-picture";
import { CategoryReorderList } from "./category-reorder-list";
import { AddonDialog } from "./addon-dialog";
import { AddonRecipeDialog } from "./addon-recipe-dialog";
import { MenuItemDialog } from "./menu-item-dialog";
import { BranchAddonAvailabilitySwitch, BranchMenuItemAvailabilitySwitch } from "./branch-availability-switch";
import { invalidateCatalog } from "./util";
import { useAddonCostMap } from "./costing";
import { exportRecipeBook, type RecipeExportKind } from "./recipe-book-export";
import { recipeBookMeta, recipeBookSheetLabels } from "./recipe-book";
import {
  createMenuItem,
  duplicateItem,
  getListAddonCostsQueryOptions,
  getListAddonItemsQueryOptions,
  getListMenuCatalogQueryKey,
  getListMenuCatalogQueryOptions,
  listMenuCatalog,
  patchOption,
  updateCategory,
  updateMenuItem,
  useDeleteCategory,
  useDeleteMenuItem,
  useDeleteOption,
  useListAddonItems,
  useListBranchAddonOverrides,
  useListBranchMenuOverrides,
  useListCategories,
  useListMenuCatalog,
} from "@/data/api/generated/api";
import { useAttemptKeys } from "@/lib/attempt-key";
import type {
  AddonItem,
  BranchAddonOverride,
  BranchMenuOverride,
  Category,
  MenuItem,
  MenuItemWithCosts,
  PatchOptionRequest,
  UpdateCategoryRequest,
  UpdateMenuItemRequest,
} from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { getTranslatedName } from "@/lib/translation";
import { runBulk } from "@/lib/bulk-runner";
import { pagingFrom, useDropUnknown, useListFilters, useSearchInput, tableStateFrom } from "@/data/scope/use-list-filters";
import { usePaging } from "@/hooks/use-paging";
import { keepScope } from "@/data/scope/list-search";
import { menuItemsSearch } from "./search";
import { menuItemsListParams } from "./queries";
import { keepWhilePaging } from "@/data/api/keep-while-paging";
import { exportFile, type ExcelColumn, toastExportError } from "@/lib/excel";
import { EXPORT_REQUEST, fetchAllPages } from "@/lib/export-all";
import { useExportLogo } from "@/hooks/use-export-logo";
import { useOrgId } from "@/hooks/use-org-id";
import { useScope } from "@/data/scope/use-scope";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { currencyLabel, fmtNumber } from "@/lib/format";
import { PriceTaxHint } from "./price-tax-hint";
import { intent } from "@/lib/prefetch/intent";
import { useWarmRoute } from "@/lib/prefetch/nav-context";
import { pastedPricePiastres } from "./paste-price";


const ALL = "__all__";

export function MenuItemsPage() {
  const { t, i18n } = useTranslation();
  // One client_ref per pasted row across "Retry failed": a row whose answer
  // never came is not created twice (sweep T4).
  const keys = useAttemptKeys();
  const lang = i18n.language;
  const confirm = useConfirm();
  const navigate = useNavigate();
  const orgId = useOrgId();
  const enabled = !!orgId;
  // When a single branch is scoped (top bar), each card gets an inline
  // "Available at this branch" toggle. No branch selected → org catalog only.
  const { branchId: scopedBranchId } = useScope();

  // Tab, filters, search and page live in the URL (features/menu/search.ts),
  // so opening an item and coming back lands on the same filtered page.
  const filters = useListFilters(menuItemsSearch);
  const { values: f, set } = filters;
  const tab = f.tab;
  const setTab = (v: typeof f.tab) => set({ tab: v });
  const categoryFilter = f.cat || ALL;
  const setCategoryFilter = (v: string) => set({ cat: v === ALL ? "" : v });
  // Recipe filter: "missing" is the onboarding worklist — items that still
  // deduct nothing from stock and cost zero.
  const recipeFilter = f.recipe;
  // The filter reads recipes, so it is offered (and sent) only with recipes.read.
  const canFilterRecipes = useAuthz().can(Cap.recipesRead);
  const addonType = f.type || ALL;
  const setAddonType = (v: string) => set({ type: v === ALL ? "" : v, apage: undefined });
  // The items grid is paged by the server: its page and rows per page (the shared pager's).
  const itemsPaging = usePaging({ url: pagingFrom(filters) });
  const [itemsSearch, setItemsSearch] = useSearchInput(f.q, (q) => set({ q }), 300);

  const [itemOpen, setItemOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [addonOpen, setAddonOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState<AddonItem | null>(null);
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [recipeAddon, setRecipeAddon] = useState<AddonItem | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [reordering, setReordering] = useState(false);
  const [exporting, setExporting] = useState(false);
  const logoUrl = useExportLogo();

  const queryClient = useQueryClient();
  const addonsActive = tab === "addons";

  // One builder for the page AND the sidebar prefetch (queries.ts), so both ask for the same key.
  const itemsParams = useMemo(
    () => menuItemsListParams(orgId, f, canFilterRecipes, itemsPaging.size),
    [orgId, f, canFilterRecipes, itemsPaging.size],
  );

  const categories = useListCategories({ org_id: orgId ?? "" }, { query: { enabled } });
  // Add-on list loads on mount (cheap — powers the tab count badge); the heavier
  // add-on cost rollup is deferred to the Add-ons tab (prefetched on hover).
  const addons = useListAddonItems({ org_id: orgId ?? "" }, { query: { enabled } });
  // Paging keeps the count badge while the grid shows skeleton cards; a filter change shows skeletons.
  const items = useListMenuCatalog(itemsParams, {
    query: { enabled, placeholderData: keepWhilePaging(getListMenuCatalogQueryKey(itemsParams)) },
  });
  const addonCostMap = useAddonCostMap(orgId, addonsActive);

  // Branch availability overrides (only when a single branch is scoped). These
  // power the inline per-branch toggle on item/add-on cards.
  const scopedOn = enabled && !!scopedBranchId;
  const menuOverrides = useListBranchMenuOverrides({ branch_id: scopedBranchId ?? "" }, { query: { enabled: scopedOn } });
  const addonOverrides = useListBranchAddonOverrides({ branch_id: scopedBranchId ?? "" }, { query: { enabled: scopedOn } });
  const ovrByItem = useMemo(() => {
    const m = new Map<string, BranchMenuOverride>();
    for (const o of menuOverrides.data ?? []) m.set(o.menu_item_id, o);
    return m;
  }, [menuOverrides.data]);
  const ovrByAddon = useMemo(() => {
    const m = new Map<string, BranchAddonOverride>();
    for (const o of addonOverrides.data ?? []) m.set(o.addon_item_id, o);
    return m;
  }, [addonOverrides.data]);

  // A combo is a menu item of kind "combo": its slots live in the combo editor, not the studio.
  const studioTarget = (id: string, kind?: string) =>
    kind === "combo"
      ? { to: "/menu/combos/$comboId", params: { comboId: id }, search: keepScope }
      : { to: "/menu/items/$itemId", params: { itemId: id }, search: keepScope };
  // Predictive prefetch: the editor's page queries, through the route registry, before the click lands.
  const warmRoute = useWarmRoute();
  const prefetchItem = (m: Pick<MenuItem, "id" | "kind">) => warmRoute?.(studioTarget(m.id, m.kind));
  const openStudio = (id: string, kind?: string) => void navigate(studioTarget(id, kind) as never);
  const prefetchItemsPage = (page: number) => {
    if (page < 1 || page > itemsPageCount) return;
    void queryClient.prefetchQuery(getListMenuCatalogQueryOptions({ ...itemsParams, page }));
  };
  const prefetchAddons = () => {
    if (!orgId) return;
    void queryClient.prefetchQuery(getListAddonItemsQueryOptions({ org_id: orgId }));
    void queryClient.prefetchQuery(getListAddonCostsQueryOptions({ org_id: orgId }));
  };

  const catList = useMemo(() => categories.data ?? [], [categories.data]);
  const itemList: MenuItemWithCosts[] = items.data?.data ?? [];
  const itemsTotal = items.data?.total ?? 0;
  const itemsPageCount = items.data?.total_pages ?? 0;
  // Predictive prefetch: the next page loads before the user clicks Next.
  useEffect(() => {
    if (items.data) prefetchItemsPage(f.page + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.data, f.page]);
  const addonList = useMemo(() => addons.data ?? [], [addons.data]);
  const tname = (n: { name: string; name_translations?: unknown }) => getTranslatedName(n, lang);
  const catName = (id?: string | null) => {
    const c = catList.find((x) => x.id === id);
    return c ? tname(c) : "—";
  };

  const onErr = (e: unknown) => toast.error(getErrorMessage(e));
  const onDeleted = () => {
    toast.success(t("common.savedChanges", "Changes saved"));
    void invalidateCatalog();
  };
  const delItem = useDeleteMenuItem({ mutation: { onSuccess: onDeleted, onError: onErr } });
  // Add-ons are modifier OPTIONS post-unification (same stable ids) — deletes go
  // through the options endpoint (soft-deactivates when order-referenced).
  const delAddon = useDeleteOption({ mutation: { onSuccess: onDeleted, onError: onErr } });
  const delCategory = useDeleteCategory({ mutation: { onSuccess: onDeleted, onError: onErr } });

  const commitOk = () => {
    void invalidateCatalog();
    toast.success(t("common.savedChanges", "Changes saved"));
  };
  const commitItem = async (m: MenuItem, patch: Record<string, unknown>) => {
    try {
      await updateMenuItem(m.id, patch as UpdateMenuItemRequest);
      commitOk();
    } catch (e) {
      onErr(e);
    }
  };
  const commitAddon = async (a: AddonItem, patch: Record<string, unknown>) => {
    try {
      // Unified model: an add-on IS a modifier option (stable id). Map the
      // legacy field names onto the option patch; `addon_type` is the option's
      // GROUP and is not inline-editable (moving groups = the edit dialog).
      const p: PatchOptionRequest = {};
      if ("default_price" in patch) p.price = patch.default_price as number;
      if ("is_active" in patch) p.is_active = patch.is_active as boolean;
      if ("name" in patch) p.name = patch.name as string;
      await patchOption(a.id, p);
      commitOk();
    } catch (e) {
      onErr(e);
    }
  };
  const commitCategory = async (c: Category, patch: Record<string, unknown>) => {
    try {
      await updateCategory(c.id, patch as UpdateCategoryRequest);
      commitOk();
    } catch (e) {
      onErr(e);
    }
  };


  const duplicate = async (item: MenuItem) => {
    try {
      // Studio deep-copy (server-side): sizes + recipes + modifier attachments +
      // options + overrides in one call — the old client-side loop silently
      // dropped slots/optionals/allowlist. The copy starts inactive, as before.
      const created = await duplicateItem(item.id);
      await updateMenuItem(created.id, { is_active: false });
      void invalidateCatalog();
      toast.success(t("menu.grid.duplicated", { name: item.name, defaultValue: "Item duplicated" }));
    } catch (e) {
      onErr(e);
    }
  };

  const createFromPaste = async (rows: Record<string, string>[]) => {
    const byName = new Map(catList.map((c) => [c.name.trim().toLowerCase(), c.id]));
    const { ok, failed } = await runBulk(rows, (row) => {
      const categoryId = byName.get((row.category ?? "").trim().toLowerCase());
      if (!categoryId) return Promise.reject(new Error(row.category ?? ""));
      const basePrice = pastedPricePiastres(row.base_price);
      if (basePrice === null) return Promise.reject(new Error(row.base_price ?? ""));
      const act = { org_id: orgId ?? "", name: row.name, base_price: basePrice, category_id: categoryId, description: row.description || null };
      return createMenuItem({ ...act, client_ref: keys.keyFor(act) });
    });
    void invalidateCatalog();
    if (failed.length > 0) {
      toast.error(t("menu.grid.bulkCreateFailed", { ok: ok.length, failed: failed.length, defaultValue: "Some rows failed" }), {
        action: { label: t("menu.grid.retryFailed", "Retry failed"), onClick: () => void createFromPaste(failed.map((f) => f.row)) },
      });
    } else {
      toast.success(t("menu.grid.bulkCreated", { count: ok.length, defaultValue: `${ok.length} created` }));
    }
  };

  // Field configs
  const itemTitle: EditableField<MenuItemWithCosts> = { key: "name", label: t("common.name", "Name"), type: "text", getValue: (m) => m.name, renderDisplay: (m) => <span className="font-semibold">{tname(m)}</span> };
  const itemFields: EditableField<MenuItemWithCosts>[] = useMemo(
    () => [
      // Read-only on purpose. An item has no price of its own: price lives in
      // its sizes, and the number here is the item's "from" price — the lowest
      // of them. The only way to change it is the item editor's size list.
      { key: "base_price", label: t("common.price", "Price"), type: "money", getValue: (m) => m.base_price, editable: false },
      { key: "category_id", label: t("common.category", "Category"), type: "select", options: catList.map((c) => ({ value: c.id, label: tname(c) })), getValue: (m) => m.category_id ?? "" },
      { key: "is_active", label: t("common.active", "Active"), type: "boolean", getValue: (m) => m.is_active },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catList, lang, t],
  );
  const addonTitle: EditableField<AddonItem> = { key: "name", label: t("common.name", "Name"), type: "text", getValue: (a) => a.name, renderDisplay: (a) => <span className="font-semibold">{tname(a)}</span> };
  const addonFields: EditableField<AddonItem>[] = [
    { key: "addon_type", label: t("menu.addonType", "Type"), type: "text", getValue: (a) => a.addon_type },
    { key: "default_price", label: t("common.price", "Price"), type: "money", getValue: (a) => a.default_price },
    { key: "is_active", label: t("common.active", "Active"), type: "boolean", getValue: (a) => a.is_active },
  ];
  const catTitle: EditableField<Category> = { key: "name", label: t("common.name", "Name"), type: "text", getValue: (c) => c.name, renderDisplay: (c) => <span className="font-semibold">{tname(c)}</span> };
  const catFields: EditableField<Category>[] = [
    { key: "is_active", label: t("common.active", "Active"), type: "boolean", getValue: (c) => c.is_active },
  ];

  const addonTypes = useMemo(() => Array.from(new Set(addonList.map((a) => a.addon_type))).sort(), [addonList]);
  // A remembered filter whose category / add-on group was deleted meanwhile
  // falls back to "All" instead of showing an empty list with a blank select.
  useDropUnknown(f.cat, categories.data ? catList.map((c) => c.id) : undefined, () => set({ cat: "" }));
  useDropUnknown(f.type, addons.data ? addonTypes : undefined, () => set({ type: "" }));
  const addonsByType = useMemo(() => (addonType === ALL ? addonList : addonList.filter((a) => a.addon_type === addonType)), [addonList, addonType]);

  const confirmDelete = async (name: string, description: string, run: () => void) => {
    if (await confirm({ title: t("common.confirmDelete", { name, defaultValue: `Delete "${name}"?` }), description, destructive: true, confirmLabel: t("common.delete", "Delete") })) run();
  };

  /**
   * The Items sheet re-runs the grid's own catalog query — same category, same
   * search — and walks every page. The grid shows 24 rows at a time, and a file
   * titled "Items" holding 24 of three hundred is worse than no file at all.
   * Categories and add-ons come from unpaginated endpoints, so those two sheets
   * are already whole in memory.
   */
  // The menu workbook's sheets, in its order: named once for the file and the
  // Export panel (a PDF prints one).
  const menuSheets = [t("nav.items", "Items"), t("menu.categories", "Categories"), t("menu.addons", "Add-ons")];
  const handleExport = async (pick?: ExportPick) => {
    setExporting(true);
    try {
      const allItems = await fetchAllPages<MenuItemWithCosts>(
        async (offset, limit) => {
          const res = await listMenuCatalog(
            { ...itemsParams, page: Math.floor(offset / limit) + 1, per_page: limit },
            EXPORT_REQUEST,
          );
          return { rows: res.data, total: res.total };
        },
        (m) => m.id,
      );
      const itemCols: ExcelColumn<MenuItemWithCosts>[] = [
        { header: t("common.name", "Name"), accessor: (m) => tname(m), type: "text", width: 26 },
        { header: t("common.category", "Category"), accessor: (m) => catName(m.category_id), type: "text", width: 20 },
        { header: t("common.price", "Price"), accessor: (m) => m.base_price, type: "money", width: 14, total: true },
        { header: t("common.status", "Status"), accessor: (m) => (m.is_active ? t("common.active", "Active") : t("common.inactive", "Inactive")), type: "text", width: 12 },
      ];
      const catCols: ExcelColumn<Category>[] = [
        { header: t("common.name", "Name"), accessor: (c) => tname(c), type: "text", width: 24 },
        { header: t("common.status", "Status"), accessor: (c) => (c.is_active ? t("common.active", "Active") : t("common.inactive", "Inactive")), type: "text", width: 12 },
      ];
      const addonCols: ExcelColumn<AddonItem>[] = [
        { header: t("common.name", "Name"), accessor: (a) => tname(a), type: "text", width: 24 },
        { header: t("menu.addonType", "Type"), accessor: (a) => a.addon_type, type: "text", width: 16 },
        { header: t("common.price", "Price"), accessor: (a) => a.default_price, type: "money", width: 14, total: true },
        { header: t("common.status", "Status"), accessor: (a) => (a.is_active ? t("common.active", "Active") : t("common.inactive", "Inactive")), type: "text", width: 12 },
      ];
      const [itemsSheet, categoriesSheet, addonsSheet] = menuSheets;
      await exportFile(
        {
          filename: "Madar-Menu",
          logoUrl,
          sheets: [
            { name: itemsSheet, title: itemsSheet, rows: allItems as unknown as Record<string, unknown>[], columns: itemCols as unknown as ExcelColumn<Record<string, unknown>>[], totals: true },
            { name: categoriesSheet, title: categoriesSheet, rows: catList as unknown as Record<string, unknown>[], columns: catCols as unknown as ExcelColumn<Record<string, unknown>>[] },
            { name: addonsSheet, title: addonsSheet, rows: addonList as unknown as Record<string, unknown>[], columns: addonCols as unknown as ExcelColumn<Record<string, unknown>>[], totals: true },
          ],
        },
        pick,
      );
    } catch (e) {
      toastExportError(e);
      throw e;
    } finally {
      setExporting(false);
    }
  };

  /**
   * The recipe files: the book follows the grid's own filters (category,
   * search, recipe) and is read whole in one request, so there is no walk.
   */
  const handleRecipeExport = async (kind: RecipeExportKind, pick: ExportPick) => {
    setExporting(true);
    try {
      await exportRecipeBook(kind, {
        params: {
          org_id: itemsParams.org_id,
          category_id: itemsParams.category_id,
          search: itemsParams.search,
          has_recipe: itemsParams.has_recipe,
        },
        meta: recipeBookMeta({ category: f.cat ? catName(f.cat) : undefined, search: f.q, recipe: recipeFilter }, t),
        logoUrl,
        lang,
        t,
      }, pick);
    } finally {
      setExporting(false);
    }
  };

  if (!enabled) {
    return (
      <Page>
        <PageHeader title={t("nav.menu", "Menu")} />
        <EmptyState icon={Store} title={t("menu.pickOrg", "Select an organization to manage its menu")} />
      </Page>
    );
  }

  const imgTile = (url: string | null | undefined, Icon: typeof CupSoda) => (
    <span className="grid size-11 place-items-center overflow-hidden rounded-[10px] bg-secondary text-muted-foreground">
      {url ? <img src={url} alt="" className="size-full object-cover" /> : <Icon className="size-5" aria-hidden />}
    </span>
  );
  const imgAssetTile = (entity: unknown, url: string | null | undefined, Icon: typeof CupSoda) => (
    <span className="grid size-11 place-items-center overflow-hidden rounded-[10px] bg-secondary text-muted-foreground">
      {entity && (assetOf(entity) || url) ? (
        <AssetImage asset={assetOf(entity)} legacyUrl={url} sizes="128px" className="size-full object-cover" />
      ) : (
        <Icon className="size-5" aria-hidden />
      )}
    </span>
  );

  return (
    <Page>
      <PageHeader
        title={t("nav.menu", "Menu")}
        subtitle={<>{t("menu.subtitle", "Manage items, add-ons and categories")}<PriceTaxHint className="mt-0.5 block text-xs text-muted-foreground" /></>}
        below={
          <SegmentedControl
            value={tab}
            onChange={setTab}
            prefetch="tab"
            options={[
              { value: "items", label: <>{t("nav.items", "Items")}<CountBadge n={itemsTotal} /></> },
              { value: "addons", label: <span onMouseEnter={prefetchAddons}>{t("menu.addons", "Add-ons")}<CountBadge n={addonList.length} /></span> },
              { value: "categories", label: <>{t("menu.categories", "Categories")}<CountBadge n={catList.length} /></> },
            ]}
          />
        }
      />

      <div className="space-y-4">
        {!scopedBranchId && (tab === "items" || tab === "addons") ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Store className="size-4 shrink-0" aria-hidden />
            {t("menu.branchToggleHint", "Select a branch in the top bar to toggle per-branch availability here.")}
          </p>
        ) : null}

        {tab === "items" ? (
          <EditableCardGrid<MenuItemWithCosts>
            rows={itemList}
            getRowId={(m) => m.id}
            titleField={itemTitle}
            fields={itemFields}
            renderImage={(m) => imgAssetTile(m, m.image_url, CupSoda)}
            footer={(m) => (
              <div className="space-y-2">
                <ItemSizePrices skus={m.sku_costs ?? []} />
                {scopedBranchId ? (
                  <BranchMenuItemAvailabilitySwitch branchId={scopedBranchId} menuItemId={m.id} override={ovrByItem.get(m.id)} />
                ) : null}
              </div>
            )}
            onCommitRow={commitItem}
            onRowPrefetch={prefetchItem}
            onPrefetchPage={prefetchItemsPage}
            searchValue={itemsSearch}
            onSearchChange={setItemsSearch}
            searchPlaceholder={t("common.search", "Search…")}
            serverPaging={{ ...itemsPaging, total: items.data?.total }}
            isLoading={items.isLoading || items.isPlaceholderData}
            onAdd={() => { setEditingItem(null); setItemOpen(true); }}
            addLabel={t("menu.newItem", "New item")}
            emptyState={<EmptyState icon={UtensilsCrossed} title={t("menu.noItems", "No items yet")} />}
            toolbar={
              <>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="h-9 w-auto min-w-36" aria-label={t("common.category", "Category")}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>{t("menu.allCategories", "All categories")}</SelectItem>
                    {catList.map((c) => <SelectItem key={c.id} value={c.id}>{tname(c)}</SelectItem>)}
                  </SelectContent>
                </Select>
{canFilterRecipes ? (
                                  <Select value={recipeFilter} onValueChange={(v) => set({ recipe: v as typeof f.recipe })}>
                    <SelectTrigger className="h-9 w-auto min-w-36" aria-label={t("menu.recipeFilter", "Recipe")}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("menu.recipeAll", "Any recipe")}</SelectItem>
                      <SelectItem value="missing">{t("menu.recipeMissing", "No recipe")}</SelectItem>
                      <SelectItem value="has">{t("menu.recipeHas", "Has a recipe")}</SelectItem>
                    </SelectContent>
                  </Select>
                ) : null}
                {/* Rendered here rather than through the grid's own `onExport`
                    slot: that one cannot show a busy state, and walking the
                    whole catalog takes long enough that a button which looks
                    ignored is a real complaint. */}
                <ClearFiltersButton filters={filters} keep={["tab", "type", "aq", "cq"]} />
                <ExportButton
                  onExport={handleExport}
                  sheets={menuSheets}
                  // The Items sheet is every item under the grid's filters: the server's count.
                  rowCount={itemsTotal}
                  loading={exporting}
                  // Recipes are recipes.read (the plan ceiling included): the
                  // files are offered only to those who may open a recipe.
                  {...(canFilterRecipes
                    ? {
                        fileLabel: t("recipeBook.menuFile", "Menu"),
                        more: (["recipes", "cards"] as const).map((kind) => ({
                          key: kind,
                          label: kind === "recipes" ? t("recipeBook.exportRecipes", "Recipes with costs") : t("recipeBook.exportCards", "Recipe cards, no costs"),
                          sheets: recipeBookSheetLabels(t),
                          onExport: (pick: ExportPick) => handleRecipeExport(kind, pick),
                        })),
                      }
                    : {})}
                />
              </>
            }
            onPasteRows={createFromPaste}
            pasteColumns={[
              { key: "name", header: t("common.name", "Name") },
              { key: "base_price", header: `${t("common.price", "Price")} (${currencyLabel()})` },
              { key: "category", header: t("common.category", "Category") },
              { key: "description", header: t("common.description", "Description") },
            ]}
            pasteValidate={(row) => {
              if (!row.name?.trim()) return t("menu.grid.nameRequired", "Name is required");
              // As a number field reads it: "1,250.00" (Excel's display) and Arabic digits (sweep WEB-20).
              if (pastedPricePiastres(row.base_price) === null) return t("menu.grid.priceInvalid", "Invalid price");
              if (!catList.some((c) => c.name.trim().toLowerCase() === (row.category ?? "").trim().toLowerCase())) return t("menu.grid.categoryUnknown", "Unknown category");
              return null;
            }}
            actions={(m) => (
              <>
                {m.kind === "combo" ? (
                  <DropdownMenuItem onClick={() => openStudio(m.id, m.kind)}>
                    <Pencil className="size-4" /> {t("menu.grid.comboEditor", "Open combo editor (slots, availability)")}
                  </DropdownMenuItem>
                ) : (
                  <>
                    <DropdownMenuItem onClick={() => openStudio(m.id)} {...intent(null, () => prefetchItem({ id: m.id }))}>
                      <Pencil className="size-4" /> {t("menu.grid.fullEditor", "Full editor")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => void duplicate(m)}>
                      <Copy className="size-4" /> {t("menu.grid.duplicate", "Duplicate")}
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={() => confirmDelete(m.name, t("menu.deleteItemConsequence", "It leaves the POS menu at every branch, with its sizes, recipe and branch prices. Past orders keep their lines."), () => delItem.mutate({ id: m.id }))}>
                  <Trash2 className="size-4" /> {t("common.delete", "Delete")}
                </DropdownMenuItem>
              </>
            )}
          />
        ) : tab === "addons" ? (
          <EditableCardGrid<AddonItem>
            rows={addonsByType}
            getRowId={(a) => a.id}
            titleField={addonTitle}
            fields={addonFields}
            renderImage={() => imgTile(null, Tag)}
            footer={(a) => (
              <div className="space-y-2">
                <AddonCostCell cost={addonCostMap.get(a.id)} titled hideUnknown />
                {scopedBranchId ? (
                  <BranchAddonAvailabilitySwitch branchId={scopedBranchId} addonId={a.id} override={ovrByAddon.get(a.id)} />
                ) : null}
              </div>
            )}
            onCommitRow={commitAddon}
            searchText={(a) => `${a.name} ${a.addon_type}`}
            urlState={tableStateFrom(filters, { q: "aq", page: "apage" })}
            isLoading={addons.isLoading}
            onAdd={() => { setEditingAddon(null); setAddonOpen(true); }}
            addLabel={t("menu.newAddon", "New add-on")}
            emptyState={<EmptyState icon={Tag} title={t("menu.noAddons", "No add-ons yet")} />}
            toolbar={
              addonTypes.length > 0 ? (
                <Select value={addonType} onValueChange={setAddonType}>
                  <SelectTrigger className="h-9 w-auto min-w-32"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>{t("menu.allTypes", "All types")}</SelectItem>
                    {addonTypes.map((tp) => <SelectItem key={tp} value={tp}>{tp}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : null
            }
            actions={(a) => (
              <>
                <DropdownMenuItem onClick={() => { setEditingAddon(a); setAddonOpen(true); }}>
                  <Pencil className="size-4" /> {t("common.edit", "Edit")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setRecipeAddon(a); setRecipeOpen(true); }}>
                  <ChefHat className="size-4" /> {t("menu.addonRecipe.edit", "Edit recipe")}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={() => confirmDelete(a.name, t("menu.deleteAddonConsequence", "It is removed from every item that offers it. If orders used it, it is deactivated instead so history stays intact."), () => delAddon.mutate({ oid: a.id }))}>
                  <Trash2 className="size-4" /> {t("common.delete", "Delete")}
                </DropdownMenuItem>
              </>
            )}
          />
        ) : reordering ? (
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" variant="outline" onClick={() => setReordering(false)}>
                {t("menu.categoriesDoneReordering", "Done")}
              </Button>
            </div>
            <CategoryReorderList orgId={orgId ?? ""} categories={catList} isLoading={categories.isLoading} />
          </div>
        ) : (
          <EditableCardGrid<Category>
            rows={catList}
            getRowId={(c) => c.id}
            titleField={catTitle}
            fields={catFields}
            renderImage={(c) =>
              // The picture the till shows for it: the owner's pick or upload,
              // the automatic match, or one of its items' pictures. A server
              // from before the feature sends none: its own picture, as before.
              c.resolved_image ? (
                <span className="grid size-11 place-items-center overflow-hidden rounded-[10px] bg-secondary text-muted-foreground">
                  <CategoryPicture image={c.resolved_image} className="size-full" artClassName="size-7" fallback={<Tag className="size-5" aria-hidden />} />
                </span>
              ) : (
                imgAssetTile(c, c.image_url, Tag)
              )
            }
            onCommitRow={commitCategory}
            searchText={(c) => `${c.name} ${tname(c)}`}
            urlState={tableStateFrom(filters, { q: "cq", page: "_none" })}
            isLoading={categories.isLoading}
            onAdd={() => { setEditingCategory(null); setCategoryOpen(true); }}
            addLabel={t("menu.newCategory", "New category")}
            emptyState={<EmptyState icon={Tag} title={t("menu.noCategories", "No categories yet")} />}
            toolbar={
              catList.length > 1 ? (
                <Button size="sm" variant="outline" onClick={() => setReordering(true)}>
                  {t("menu.categoriesReorder", "Reorder")}
                </Button>
              ) : null
            }
            actions={(c) => (
              <>
                <DropdownMenuItem onClick={() => { setEditingCategory(c); setCategoryOpen(true); }}>
                  <Pencil className="size-4" /> {t("common.edit", "Edit")}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={() => confirmDelete(c.name, t("menu.deleteCategoryConsequence", "The category and its kitchen routing are removed. Its items stay on the menu without a category."), () => delCategory.mutate({ id: c.id }))}>
                  <Trash2 className="size-4" /> {t("common.delete", "Delete")}
                </DropdownMenuItem>
              </>
            )}
          />
        )}
      </div>

      <MenuItemDialog orgId={orgId} categories={catList} item={editingItem} defaultCategoryId={categoryFilter !== ALL ? categoryFilter : null} open={itemOpen} onOpenChange={setItemOpen} />
      <AddonDialog orgId={orgId} addon={editingAddon} open={addonOpen} onOpenChange={setAddonOpen} />
      <AddonRecipeDialog orgId={orgId ?? ""} addon={recipeAddon} open={recipeOpen} onOpenChange={setRecipeOpen} />
      <CategoryDialog orgId={orgId} category={editingCategory} open={categoryOpen} onOpenChange={setCategoryOpen} />
    </Page>
  );
}

function CountBadge({ n }: { n: number }) {
  return <span className="ms-1.5 font-mono text-xs tabular-nums opacity-70">{fmtNumber(n)}</span>;
}

