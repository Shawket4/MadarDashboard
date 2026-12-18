import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@/components/app/link";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/app/combobox";
import { createWaste, useListBranchStock } from "@/data/api/generated/api";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { getErrorMessage } from "@/data/api/errors";
import { fmtNumber, fmtUnit } from "@/lib/format";
import { WASTE_REASONS, invalidateInventory } from "./lib";
import { keepScope } from "@/data/scope/list-search";

interface Props {
  branchId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-select an ingredient (e.g. opened from an item drawer). */
  presetIngredientId?: string | null;
}

/** Record spoilage/loss against branch stock. Reused by Today and item detail. */
export function WasteDialog({ branchId, open, onOpenChange, presetIngredientId }: Props) {
  // One client_ref per waste across retries: never written off twice (sweep T4, CAT-U7).
  const keys = useDialogAttemptKeys(open);
  const { t } = useTranslation();
  const stock = useListBranchStock(branchId, undefined, { query: { enabled: open && !!branchId } });
  const [ingredientId, setIngredientId] = useState<string | null>(null);
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("expired");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setIngredientId(presetIngredientId ?? null);
      setQty("");
      setReason("expired");
      setNote("");
    }
  }, [open, presetIngredientId]);

  // The whole catalog is listed; items with nothing on hand cannot be wasted
  // (the ledger would go negative) and say so instead of hiding.
  const options = useMemo(
    () =>
      (stock.data ?? []).map((s) => ({
        value: s.org_ingredient_id,
        label: s.ingredient_name,
        keywords: s.category_name,
        // An archived ingredient is offered only while there is stock to waste down.
        hidden: !!s.archived_at && s.on_hand <= 0 && s.org_ingredient_id !== presetIngredientId,
        hint:
          s.on_hand > 0
            ? `${fmtNumber(s.on_hand)} ${fmtUnit(s.unit)}`
            : s.on_hand < 0
              ? t("inventory.catalog.belowZeroHint", { qty: `${fmtNumber(s.on_hand)} ${fmtUnit(s.unit)}`, defaultValue: `${fmtNumber(s.on_hand)} ${fmtUnit(s.unit)} (below zero)` })
              : t("inventory.waste.nothingOnHand", "nothing on hand"),
      })),
    [stock.data, t, presetIngredientId],
  );
  const selected = (stock.data ?? []).find((s) => s.org_ingredient_id === ingredientId) ?? null;
  const quantity = parseFloat(qty);
  const exceeds = selected != null && Number.isFinite(quantity) && quantity > selected.on_hand;
  const valid = !!ingredientId && Number.isFinite(quantity) && quantity > 0 && !exceeds;
  const nothingCounted = !stock.isLoading && (stock.data ?? []).every((s) => !s.has_activity);

  const submit = async () => {
    if (!valid || !ingredientId) return;
    setBusy(true);
    try {
      const act = { org_ingredient_id: ingredientId, quantity, reason, note: note.trim() || null };
      await createWaste(branchId, { ...act, client_ref: keys.keyFor({ branchId, ...act }) });
      keys.settle({ branchId, ...act });
      await invalidateInventory();
      toast.success(t("inventory.waste.recorded", "Waste recorded"));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("inventory.waste.recordTitle", "Record waste")}</DialogTitle>
          <DialogDescription>{t("inventory.waste.title", "Waste log")}</DialogDescription>
        </DialogHeader>
        {nothingCounted ? (
          <p className="rounded-lg bg-info/10 p-2.5 text-xs">
            {t("inventory.waste.countFirstHint", "This branch has no stock on record yet.")}{" "}
            <Link to="/inventory/counts" search={keepScope} className="text-primary underline">{t("inventory.waste.countFirstLink", "Count it first")}</Link>
          </p>
        ) : null}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("inventory.waste.ingredient", "Ingredient")}</Label>
            <Combobox options={options} value={ingredientId} onChange={setIngredientId} placeholder={t("inventory.stock.pickIngredient", "Pick an ingredient")} />
            {selected ? (
              <p className="text-xs text-muted-foreground">
                {t("inventory.waste.onHandHint", { qty: fmtNumber(selected.on_hand), unit: fmtUnit(selected.unit), defaultValue: `${fmtNumber(selected.on_hand)} ${fmtUnit(selected.unit)} on hand` })}
              </p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("inventory.waste.quantity", "Quantity")}</Label>
              <Input type="number" inputMode="decimal" min="0" step="0.0001" value={qty} onChange={(e) => setQty(e.target.value)} className="tabular" />
              {exceeds ? <p className="text-xs text-[color-mix(in_oklch,var(--color-destructive)_60%,var(--color-foreground))]">{t("inventory.waste.quantityExceeds", "More than on hand")}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label>{t("inventory.waste.reason", "Reason")}</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {WASTE_REASONS.map((r) => <SelectItem key={r} value={r}>{t(`inventory.waste.reasons.${r}`, r)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("inventory.waste.note", "Note")} <span className="text-muted-foreground">({t("common.optional", "optional")})</span></Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!valid} onClick={() => void submit()}>{t("inventory.waste.record", "Record waste")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
