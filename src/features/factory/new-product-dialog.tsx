import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useListCatalog } from "@/data/api/generated/api";
import type { ProductionProduct } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { invalidateInventory } from "@/features/inventory/lib";
import { ProductPicker, emptyPicker, pickerReady, resolvePicker, type PickerValue } from "./product-picker";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgId: string | null;
  excludeIds: ReadonlySet<string>;
  /** The item is settled: open its recipe editor (the recipe creates the product). */
  onPicked: (product: ProductionProduct) => void;
}

/** New product: an existing catalog item, or a new one; its first recipe is written next. */
export function NewProductDialog({ open, onOpenChange, orgId, excludeIds, onPicked }: Props) {
  const { t } = useTranslation();
  const keys = useDialogAttemptKeys(open);
  const [value, setValue] = useState<PickerValue>(emptyPicker());
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setValue(emptyPicker()); }, [open]);
  const catalog = useListCatalog(orgId ?? "", undefined, { query: { enabled: open && !!orgId } });

  const go = async () => {
    if (!orgId || !pickerReady(value)) return;
    setBusy(true);
    try {
      const act = { orgId, ...value };
      const item = await resolvePicker(orgId, value, catalog.data ?? [], keys.keyFor(act));
      keys.settle(act);
      if (value.mode === "new") await invalidateInventory();
      onOpenChange(false);
      onPicked({ org_ingredient_id: item.id, name: item.name, unit: item.unit, is_producible: false, versions: 0 });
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
          <DialogTitle>{t("factory.products.new", "New product")}</DialogTitle>
          <DialogDescription>{t("factory.products.newHint", "A product is an item in the catalog that the factory makes. Pick an existing item or create one.")}</DialogDescription>
        </DialogHeader>
        <ProductPicker orgId={orgId} value={value} onChange={setValue} excludeIds={excludeIds} enabled={open} />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!pickerReady(value)} onClick={() => void go()}>{t("common.next", "Next")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
