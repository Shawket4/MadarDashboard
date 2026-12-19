import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { createMenuItem, putSizeRecipe, putSizes, useListCategories } from "@/data/api/generated/api";
import type { ProductionProduct } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { invalidateCatalog, ONE_SIZE } from "@/features/menu/util";
import { invalidateRecipes } from "@/features/recipes/util";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { egpToWholePiastres, parseQty, unitLabel } from "./lib";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgId: string | null;
  product: Pick<ProductionProduct, "org_ingredient_id" | "name" | "unit">;
}

/**
 * Sell this product: a menu item whose one size takes `per sale` of the
 * product (1 whole, or 0.125 for a slice of eight). The till sells it like any
 * other item, through the existing menu and recipe APIs.
 */
export function SellDialog({ open, onOpenChange, orgId, product }: Props) {
  const { t } = useTranslation();
  const keys = useDialogAttemptKeys(open);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [perSale, setPerSale] = useState("1");
  const [busy, setBusy] = useState(false);
  const categories = useListCategories({ org_id: orgId ?? "" }, { query: { enabled: open && !!orgId } });

  useEffect(() => {
    if (!open) return;
    setName(product.name);
    setCategoryId("");
    setPrice("");
    setPerSale("1");
  }, [open, product.name]);

  const piastres = egpToWholePiastres(price);
  const per = parseQty(perSale);
  const valid = !!orgId && !!name.trim() && !!categoryId && piastres != null && !!per;

  const create = async () => {
    if (!valid || !orgId || piastres == null || !per) return;
    setBusy(true);
    try {
      const act = { orgId, name: name.trim(), categoryId, piastres };
      const item = await createMenuItem({ org_id: orgId, name: act.name, category_id: categoryId, base_price: piastres, client_ref: keys.keyFor(act) });
      // The price lives on the size; its id is what the recipe is written against.
      const studio = await putSizes(item.id, { sizes: [{ label: ONE_SIZE, price: piastres, sort: 0, is_active: true }] });
      const size = studio.sizes.find((s) => s.label === ONE_SIZE) ?? studio.sizes[0];
      await putSizeRecipe(size.id, { lines: [{ ingredient_id: product.org_ingredient_id, quantity: per, unit: product.unit }] });
      keys.settle(act);
      await Promise.all([invalidateCatalog(), invalidateRecipes()]);
      toast.success(t("factory.sell.done", { name: act.name, defaultValue: `${act.name} is on the menu.` }));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("factory.sell.title", "Sell this product")}</DialogTitle>
          <DialogDescription>{t("factory.sell.body", "Creates a menu item whose sale takes the product from the branch's stock. The till sells it like any other item.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="sell-name">{t("factory.sell.name", "Menu item name")}</Label>
            <Input id="sell-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("factory.sell.category", "Menu category")}</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>{(categories.data ?? []).filter((c) => c.is_active).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sell-price">{t("factory.sell.price", "Price")}</Label>
              <Input id="sell-price" type="number" inputMode="decimal" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className="tabular" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sell-per">{t("factory.sell.perSale", "Takes per sale")}</Label>
              <div className="flex items-center gap-2">
                <Input id="sell-per" type="number" inputMode="decimal" min="0" step="0.001" value={perSale} onChange={(e) => setPerSale(e.target.value)} className="tabular" />
                <span className="text-sm text-muted-foreground">{unitLabel(t, product.unit)}</span>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t("factory.sell.perSaleHint", { unit: unitLabel(t, product.unit), defaultValue: `1 for a whole ${unitLabel(t, product.unit)}, 0.125 for a slice of eight.` })}</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!valid} onClick={() => void create()}>{t("factory.sell.create", "Create menu item")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
