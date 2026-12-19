import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";

import { Combobox } from "@/components/app/combobox";
import { SegmentedControl } from "@/components/app/segmented-control";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createCatalogItem, useListCatalog, useListIngredientCategories } from "@/data/api/generated/api";
import { isPickable } from "@/features/inventory/archive";
import { UNITS } from "@/features/inventory/lib";
import type { AttemptKeys } from "@/lib/attempt-key";
import { unitLabel } from "./lib";

/** What the picker holds: an existing catalog item, or a new one to create. */
export interface PickerValue {
  mode: "existing" | "new";
  itemId: string | null;
  name: string;
  unit: string;
  categoryId: string;
}

export const emptyPicker = (): PickerValue => ({ mode: "existing", itemId: null, name: "", unit: "pcs", categoryId: "" });

export const pickerReady = (v: PickerValue): boolean => (v.mode === "existing" ? !!v.itemId : v.name.trim().length > 0 && !!v.categoryId);

/**
 * Settle the picker on a catalog item: the chosen one, or a freshly created one
 * (through the existing catalog create, so it reaches tills by the catalog
 * path). The key is `keys.keyFor(act)`, so a retried create is the same item;
 * the caller settles `act` once it has succeeded.
 */
export async function resolvePicker(
  orgId: string, v: PickerValue, items: { id: string; name: string; unit: string }[], keys: AttemptKeys, act: unknown,
): Promise<{ id: string; name: string; unit: string }> {
  if (v.mode === "existing") {
    const hit = items.find((i) => i.id === v.itemId);
    if (!hit) throw new Error("item not found");
    return hit;
  }
  const created = await createCatalogItem(orgId, { name: v.name.trim(), unit: v.unit, category_id: v.categoryId, client_ref: keys.keyFor(act) });
  return { id: created.id, name: created.name, unit: created.unit };
}

interface Props {
  orgId: string | null;
  value: PickerValue;
  onChange: (v: PickerValue) => void;
  /** Catalog items that already are products: not offered again. */
  excludeIds?: ReadonlySet<string>;
  enabled: boolean;
}

/** Pick an existing catalog item, or name a new one (name, unit, category). */
export function ProductPicker({ orgId, value, onChange, excludeIds, enabled }: Props) {
  const { t } = useTranslation();
  const catalog = useListCatalog(orgId ?? "", undefined, { query: { enabled: enabled && !!orgId } });
  const categories = useListIngredientCategories(orgId ?? "", { query: { enabled: enabled && !!orgId } });
  const options = useMemo(
    () => (catalog.data ?? [])
      .filter((c) => isPickable(c) && !excludeIds?.has(c.id))
      .map((c) => ({ value: c.id, label: c.name, keywords: c.category_name, hint: unitLabel(t, c.unit) })),
    [catalog.data, excludeIds, t],
  );
  // A new item starts in "general" like the catalog's own dialog.
  useEffect(() => {
    if (value.mode !== "new" || value.categoryId) return;
    const general = (categories.data ?? []).find((c) => c.slug === "general") ?? categories.data?.[0];
    if (general) onChange({ ...value, categoryId: general.id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.mode, categories.data]);

  return (
    <div className="space-y-3">
      <SegmentedControl<"existing" | "new">
        value={value.mode}
        onChange={(mode) => onChange({ ...value, mode })}
        options={[
          { value: "existing", label: t("factory.products.pickItem", "Item") },
          { value: "new", label: t("factory.products.createItem", "Create a new item") },
        ]}
      />
      {value.mode === "existing" ? (
        <Combobox options={options} value={value.itemId} onChange={(id) => onChange({ ...value, itemId: id })} placeholder={t("factory.products.pickItem", "Item")} />
      ) : (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="pp-name">{t("factory.products.itemName", "Name")}</Label>
            <Input id="pp-name" value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("factory.products.itemUnit", "Unit")}</Label>
              <Select value={value.unit} onValueChange={(unit) => onChange({ ...value, unit })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{UNITS.map((u) => <SelectItem key={u} value={u}>{unitLabel(t, u)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("factory.products.itemCategory", "Category")}</Label>
              <Select value={value.categoryId} onValueChange={(categoryId) => onChange({ ...value, categoryId })}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>{(categories.data ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
