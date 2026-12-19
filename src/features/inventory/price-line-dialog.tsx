import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/app/combobox";
import { DatePicker } from "@/components/app/date-picker";
import type { CreatePriceLineRequest, OrgIngredient, Supplier, SupplierPriceLine, UpdatePriceLineRequest } from "@/data/api/generated/models";
import { createPriceLine, updatePriceLine } from "@/data/api/generated/api";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { getErrorMessage } from "@/data/api/errors";
import { costPiastresToEgpText, egpTextToCostPiastres } from "@/lib/format";
import { isPickable } from "./archive";
import { invalidateInventory } from "./lib";
import { OTHER_UNIT, needsUnitsPer, parseDays, purchaseUnitsFor } from "./price-lines";

interface Props {
  orgId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suppliers: Supplier[];
  catalog: OrgIngredient[];
  /** Edit this line; absent = a new one. */
  line?: SupplierPriceLine | null;
}

const numText = (n: number | null | undefined): string => (n == null ? "" : String(n));

/** A decimal typed as text, or null when blank/invalid/negative. */
function parseQty(text: string): number | null {
  const s = text.trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function PriceLineDialog({ orgId, open, onOpenChange, suppliers, catalog, line }: Props) {
  const { t } = useTranslation();
  const editing = !!line;
  const keys = useDialogAttemptKeys(open);

  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);
  const [unit, setUnit] = useState("");
  const [otherUnit, setOtherUnit] = useState("");
  const [unitsPer, setUnitsPer] = useState("");
  const [minQty, setMinQty] = useState("");
  const [price, setPrice] = useState("");
  const [leadDays, setLeadDays] = useState("");
  const [priority, setPriority] = useState("1");
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [code, setCode] = useState("");
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);

  const catalogById = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);
  const ing = itemId ? catalogById.get(itemId) : undefined;
  const unitOptions = useMemo(() => purchaseUnitsFor(ing), [ing]);

  useEffect(() => {
    if (!open) return;
    setSupplierId(line?.supplier_id ?? null);
    setItemId(line?.org_ingredient_id ?? null);
    const lineIng = line ? catalogById.get(line.org_ingredient_id) : undefined;
    const known = line ? purchaseUnitsFor(lineIng).includes(line.purchase_unit) : true;
    setUnit(line ? (known ? line.purchase_unit : OTHER_UNIT) : "");
    setOtherUnit(line && !known ? line.purchase_unit : "");
    setUnitsPer(line && !known ? numText(line.units_per_purchase_unit) : "");
    setMinQty(line ? numText(line.min_qty) : "");
    setPrice(line ? costPiastresToEgpText(line.price_exact) : "");
    setLeadDays(numText(line?.lead_days));
    setPriority(String(line?.priority ?? 1));
    setValidFrom(line?.valid_from ?? "");
    setValidTo(line?.valid_to ?? "");
    setCode(line?.supplier_code ?? "");
    setActive(line?.is_active ?? true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, line]);

  const supplierOptions = useMemo(
    () => suppliers.filter((s) => s.is_active || s.id === line?.supplier_id).map((s) => ({ value: s.id, label: s.name })),
    [suppliers, line],
  );
  const itemOptions = useMemo(() => catalog.map((c) => ({ value: c.id, label: c.name, hidden: !isPickable(c) })), [catalog]);

  const onPickItem = (id: string) => {
    setItemId(id);
    const next = catalogById.get(id);
    // The pack is what a supplier quotes in; else the stock unit.
    setUnit(next?.pack_unit ?? next?.unit ?? "");
    setOtherUnit("");
    setUnitsPer("");
  };

  const effectiveUnit = unit === OTHER_UNIT ? otherUnit.trim() : unit;
  const askUnitsPer = unit === OTHER_UNIT || needsUnitsPer(ing, effectiveUnit);
  const priceExact = egpTextToCostPiastres(price);
  const minQtyN = minQty.trim() === "" ? 0 : parseQty(minQty);
  const unitsPerN = askUnitsPer ? parseQty(unitsPer) : null;
  const leadN = leadDays.trim() === "" ? null : parseDays(leadDays);
  const priorityN = /^\d+$/.test(priority.trim()) && Number(priority) >= 1 ? Number(priority) : null;
  const datesOk = !validFrom || !validTo || validFrom <= validTo;

  const canSave =
    !!supplierId && !!itemId && !!effectiveUnit && priceExact != null && minQtyN != null &&
    (!askUnitsPer || (unitsPerN != null && unitsPerN > 0)) &&
    (leadDays.trim() === "" || leadN != null) && priorityN != null && datesOk;

  const submit = async () => {
    if (!canSave || !supplierId || !itemId || priceExact == null || minQtyN == null || priorityN == null) return;
    setBusy(true);
    try {
      if (editing && line) {
        // A PATCH: only what changed; null clears.
        const patch: UpdatePriceLineRequest = {};
        if (effectiveUnit !== line.purchase_unit) patch.purchase_unit = effectiveUnit;
        if (askUnitsPer && unitsPerN !== (line.units_per_purchase_unit ?? null)) patch.units_per_purchase_unit = unitsPerN;
        if (minQtyN !== line.min_qty) patch.min_qty = minQtyN;
        if (priceExact !== line.price_exact) patch.price_exact = priceExact;
        if (leadN !== (line.lead_days ?? null)) patch.lead_days = leadN;
        if (priorityN !== line.priority) patch.priority = priorityN;
        if ((validFrom || null) !== (line.valid_from ?? null)) patch.valid_from = validFrom || null;
        if ((validTo || null) !== (line.valid_to ?? null)) patch.valid_to = validTo || null;
        if ((code.trim() || null) !== (line.supplier_code ?? null)) patch.supplier_code = code.trim() || null;
        if (active !== line.is_active) patch.is_active = active;
        if (Object.keys(patch).length > 0) await updatePriceLine(line.id, patch);
      } else {
        const act: Omit<CreatePriceLineRequest, "client_ref"> = {
          supplier_id: supplierId,
          org_ingredient_id: itemId,
          purchase_unit: effectiveUnit,
          units_per_purchase_unit: askUnitsPer ? unitsPerN : null,
          min_qty: minQtyN,
          // Piastres per purchase unit, exact (up to 8 dp): never rounded to whole piastres.
          price_exact: priceExact,
          lead_days: leadN,
          priority: priorityN,
          valid_from: validFrom || null,
          valid_to: validTo || null,
          supplier_code: code.trim() || null,
        };
        await createPriceLine(orgId, { ...act, client_ref: keys.keyFor({ orgId, ...act }) });
        keys.settle({ orgId, ...act });
      }
      await invalidateInventory();
      toast.success(t("common.savedChanges", "Changes saved"));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const unitLabel = effectiveUnit ? t(`units.${effectiveUnit}`, effectiveUnit) : t("inventory.purchasing.unitFallback", "unit");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("inventory.purchasing.editPriceLine", "Edit price") : t("inventory.purchasing.newPriceLine", "New price")}
          </DialogTitle>
          <DialogDescription>{t("inventory.purchasing.priceLists", "Price lists")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.supplier", "Supplier")}</Label>
              <Combobox
                options={supplierOptions}
                value={supplierId}
                onChange={setSupplierId}
                disabled={editing}
                placeholder={t("inventory.purchasing.pickSupplier", "Select a supplier")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.item", "Item")}</Label>
              <Combobox
                options={itemOptions}
                value={itemId}
                onChange={onPickItem}
                disabled={editing}
                placeholder={t("inventory.purchasing.pickIngredient", "Pick an ingredient")}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.purchaseUnit", "Purchase unit")}</Label>
              <Select value={unit} onValueChange={setUnit} disabled={!ing}>
                <SelectTrigger className="w-full" aria-label={t("inventory.purchasing.purchaseUnit", "Purchase unit")}>
                  <SelectValue placeholder="—" />
                </SelectTrigger>
                <SelectContent>
                  {unitOptions.map((u) => <SelectItem key={u} value={u}>{t(`units.${u}`, u)}</SelectItem>)}
                  <SelectItem value={OTHER_UNIT}>{t("inventory.purchasing.otherUnit", "Another unit")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="price-line-min">{t("inventory.purchasing.fromQty", "From")}</Label>
              <Input id="price-line-min" type="number" min="0" step="0.001" value={minQty} onChange={(e) => setMinQty(e.target.value)} className="tabular" />
            </div>
          </div>

          {unit === OTHER_UNIT ? (
            <div className="space-y-1.5">
              <Label htmlFor="price-line-other-unit">{t("inventory.purchasing.otherUnitName", "Unit name")}</Label>
              <Input id="price-line-other-unit" value={otherUnit} onChange={(e) => setOtherUnit(e.target.value)} />
            </div>
          ) : null}
          {askUnitsPer ? (
            <div className="space-y-1.5">
              <Label htmlFor="price-line-units-per">
                {t("inventory.purchasing.unitsPerStock", "{{stock}} in one {{unit}}", { stock: ing ? t(`units.${ing.unit}`, ing.unit) : "", unit: unitLabel })}
              </Label>
              <Input id="price-line-units-per" type="number" min="0" step="0.0001" value={unitsPer} onChange={(e) => setUnitsPer(e.target.value)} className="tabular" />
            </div>
          ) : null}

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="price-line-price">{t("inventory.purchasing.pricePerUnit", "Price per {{unit}} (EGP)", { unit: unitLabel })}</Label>
              <Input
                id="price-line-price"
                type="text" inputMode="decimal"
                aria-invalid={price.trim() !== "" && priceExact == null ? true : undefined}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="tabular"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="price-line-lead">{t("inventory.purchasing.leadDays", "Lead time (days)")}</Label>
              <Input id="price-line-lead" type="number" min="0" max="365" step="1" value={leadDays} onChange={(e) => setLeadDays(e.target.value)} className="tabular" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="price-line-priority">{t("inventory.purchasing.priority", "Priority")}</Label>
              <Input id="price-line-priority" type="number" min="1" step="1" value={priority} onChange={(e) => setPriority(e.target.value)} className="tabular" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t("inventory.purchasing.priorityHint", "1 comes first. Priority picks the supplier; price decides only within one supplier.")}</p>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.validFrom", "Valid from")}</Label>
              <DatePicker dateOnly value={validFrom} onChange={setValidFrom} triggerClassName="w-full" placeholder={t("inventory.purchasing.validFrom", "Valid from")} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.validTo", "Valid to")}</Label>
              <DatePicker dateOnly value={validTo} onChange={setValidTo} triggerClassName="w-full" placeholder={t("inventory.purchasing.validTo", "Valid to")} />
            </div>
          </div>
          {!datesOk ? (
            <p className="text-xs text-destructive">{t("inventory.purchasing.validRangeBad", "The end date is before the start date.")}</p>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="price-line-code">{t("inventory.purchasing.supplierItemCode", "Supplier's item code")}</Label>
            <Input id="price-line-code" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>

          {editing ? (
            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label>{t("common.active", "Active")}</Label>
              <Switch checked={active} onCheckedChange={setActive} />
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!canSave} onClick={() => void submit()}>{t("common.save", "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
