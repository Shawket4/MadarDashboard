import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Combobox } from "@/components/app/combobox";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { createProductionBom, putSizeRecipe, useGetStudio, useListCatalog, useListMenuItems } from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { invalidateCatalog, ONE_SIZE } from "@/features/menu/util";
import { invalidateRecipes } from "@/features/recipes/util";
import { invalidateInventory } from "@/features/inventory/lib";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { fmtNumber } from "@/lib/format";
import { invalidateFactory, parseQty, roundHalfAway, unitLabel } from "./lib";
import { ProductPicker, emptyPicker, pickerReady, resolvePicker, type PickerValue } from "./product-picker";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgId: string | null;
  /** Catalog items that already are products: not offered. */
  excludeIds: ReadonlySet<string>;
}

/**
 * Move a menu recipe to the factory: copy one size's recipe into a factory
 * recipe whose batch makes N units. Changing the menu recipe to 1 unit of the
 * product is a separate, OFF-by-default choice, never automatic.
 */
export function MoveRecipeDialog({ open, onOpenChange, orgId, excludeIds }: Props) {
  const { t } = useTranslation();
  const keys = useDialogAttemptKeys(open);
  const [menuItemId, setMenuItemId] = useState<string | null>(null);
  const [sizeId, setSizeId] = useState("");
  const [picker, setPicker] = useState<PickerValue>(emptyPicker());
  const [batch, setBatch] = useState("1");
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMenuItemId(null); setSizeId(""); setPicker(emptyPicker()); setBatch("1"); setReplace(false);
  }, [open]);

  const items = useListMenuItems({ org_id: orgId ?? "" }, { query: { enabled: open && !!orgId } });
  const studio = useGetStudio(menuItemId ?? "", { query: { enabled: open && !!menuItemId } });
  const catalog = useListCatalog(orgId ?? "", undefined, { query: { enabled: open && !!orgId } });
  const sizes = useMemo(() => (studio.data?.sizes ?? []).filter((s) => s.is_active), [studio.data]);
  const size = sizes.find((s) => s.id === sizeId) ?? (sizes.length === 1 ? sizes[0] : null);
  // The size's own lines (a legacy NULL source counts as own), as the menu editor reads them.
  const own = useMemo(() => (size?.recipe ?? []).filter((r) => !r.source || r.source === "own"), [size]);

  const n = parseQty(batch);
  const lines = own.map((r) => ({
    org_ingredient_id: r.ingredient_id, name: r.ingredient_name, unit: r.unit,
    quantity: roundHalfAway(Number(r.usable_quantity ?? r.quantity) * (n ?? 0), 3),
  }));
  const valid = !!orgId && !!menuItemId && !!size && !!own.length && !!n && pickerReady(picker);

  const submit = async () => {
    if (!valid || !orgId || !size || !n) return;
    setBusy(true);
    try {
      const act = { orgId, size: size.id, batch: n, picker };
      const product = await resolvePicker(orgId, picker, catalog.data ?? [], keys.keyFor({ ...act, step: "item" }));
      await createProductionBom(orgId, {
        output_item_id: product.id, output_qty: n, extra_cost_per_batch: 0,
        lines: lines.map((l) => ({ org_ingredient_id: l.org_ingredient_id, quantity: l.quantity, unit: l.unit })),
        client_ref: keys.keyFor({ ...act, step: "bom" }),
      });
      if (replace) await putSizeRecipe(size.id, { lines: [{ ingredient_id: product.id, quantity: 1, unit: product.unit }] });
      keys.settle({ ...act, step: "item" });
      keys.settle({ ...act, step: "bom" });
      await Promise.all([invalidateFactory(), invalidateInventory(), invalidateRecipes(), invalidateCatalog()]);
      toast.success(t("factory.move.done", "The recipe is now a factory recipe."));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const unit = picker.mode === "existing" ? (catalog.data ?? []).find((c) => c.id === picker.itemId)?.unit ?? "pcs" : picker.unit;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("factory.move.title", "Move this recipe to the factory")}</DialogTitle>
          <DialogDescription>{t("factory.move.body", { unit: unitLabel(t, unit), defaultValue: `Copies a menu item's recipe into a factory recipe. The menu item then takes 1 ${unitLabel(t, unit)} of the product, so branches sell what the factory makes.` })}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("factory.move.menuItem", "Menu item")}</Label>
              <Combobox
                options={(items.data ?? []).filter((i) => i.is_active).map((i) => ({ value: i.id, label: i.name }))}
                value={menuItemId}
                onChange={(id) => { setMenuItemId(id); setSizeId(""); }}
                placeholder={t("factory.move.menuItem", "Menu item")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("factory.move.size", "Size")}</Label>
              <Select value={size?.id ?? ""} onValueChange={setSizeId} disabled={!sizes.length}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>{sizes.map((s) => <SelectItem key={s.id} value={s.id}>{s.label === ONE_SIZE ? t("recipes.oneSize", "One size") : s.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("factory.move.product", "Factory product")}</Label>
            <ProductPicker orgId={orgId} value={picker} onChange={setPicker} excludeIds={excludeIds} enabled={open} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mv-batch">{t("factory.move.batch", "One batch makes")}</Label>
            <div className="flex items-center gap-2">
              <Input id="mv-batch" type="number" inputMode="decimal" min="0" step="0.001" value={batch} onChange={(e) => setBatch(e.target.value)} className="tabular w-32" />
              <span className="text-sm text-muted-foreground">{unitLabel(t, unit)}</span>
            </div>
          </div>

          {lines.length ? (
            <div className="space-y-1">
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <tbody>
                    {lines.map((l) => (
                      <tr key={l.org_ingredient_id} className="border-t first:border-t-0">
                        <td className="p-2">{l.name}</td>
                        <td className="tabular p-2 text-end">{fmtNumber(l.quantity)} {unitLabel(t, l.unit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted-foreground">{t("factory.move.preview", "Each ingredient is multiplied by the batch.")}</p>
            </div>
          ) : null}

          <label className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm">
            <Checkbox checked={replace} onCheckedChange={(v) => setReplace(v === true)} className="mt-0.5" />
            <span>
              {t("factory.move.replace", { unit: unitLabel(t, unit), defaultValue: `Also change the menu recipe to 1 ${unitLabel(t, unit)} of the product` })}
              <span className="block text-xs text-muted-foreground">{t("factory.move.replaceHint", "Branches then need the product in stock to sell it. Leave this off until the factory is sending it.")}</span>
            </span>
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!valid} onClick={() => void submit()}>{t("factory.move.confirm", "Move to the factory")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
