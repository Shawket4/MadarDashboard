import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { History, Lock, Plus, X } from "lucide-react";
import { keepPreviousData } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { SummaryLine } from "@/components/app/list-row";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AnimatedFigure } from "@/components/app/animated-figure";
import { Combobox } from "@/components/app/combobox";
import { DatePicker } from "@/components/app/date-picker";
import { Separator } from "@/components/ui/separator";
import type { LastPrice, OrgIngredient, POLineInput, PurchaseOrderFull, Supplier } from "@/data/api/generated/models";
import { createPurchaseOrder, getPurchasePrice, updatePurchaseOrder, useListBranches, useListPurchaseLastPrices } from "@/data/api/generated/api";
import { useOrgModules } from "@/hooks/use-org-modules";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { useOrgId } from "@/hooks/use-org-id";
import { getErrorMessage } from "@/data/api/errors";
import { businessDate, cairoDateISO, egpToPiastres, fmtDate, fmtMoney, fmtNumber, piastresToEgp } from "@/lib/format";
import {
  estimateLineTotal, formatUnitCost, groupPlaces, invalidateInventory, lastPriceIn, lastPriceLineTotal, unitCostFromTotal, unitsForFamily,
} from "./lib";
import { isPickable } from "./archive";
import { lastPricesParams } from "./queries";

export interface POPrefillLine {
  org_ingredient_id: string;
  quantity_ordered: number;
  /** The pack the suggestion is counted in ("sack"); the base unit when absent. */
  purchase_unit?: string;
}

interface Props {
  /** The scoped location; null/absent under "All branches" (the dialog asks where). */
  branchId?: string | null;
  /** Where a reorder suggestion's group lives; wins over `branchId`. */
  prefillBranchId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suppliers: Supplier[];
  catalog: OrgIngredient[];
  prefillSupplierId?: string | null;
  prefillLines?: POPrefillLine[];
  /** Edit this order (PATCH, every line sent) instead of placing a new one. */
  editPo?: PurchaseOrderFull | null;
  /** A quote that competes with this order for the same need. */
  alternativeOf?: { id: string; ref: string } | null;
}

/** One line. The TOTAL (EGP, as on the supplier's invoice) is what is typed
 *  and sent; the unit cost is derived from it and only shown. Until someone
 *  types a total it follows the last price paid for the ingredient (this
 *  supplier's, else any supplier's) × the quantity, else the catalog's
 *  estimate. A typed total is never overwritten. */
interface LineState {
  key: number;
  ingredientId: string | null;
  purchaseUnit: string;
  qty: string;
  total: string;
  totalTouched: boolean;
  /** The order line this edits (edit mode), so the server keeps its history. */
  lineId?: string;
  /** Where the total came from (payables on): a price list, or typed by hand. */
  priceSource?: "auto" | "typed" | null;
  priceLineId?: string | null;
  /** The rule the list applied, shown under the line. */
  priceRule?: string | null;
  /** What the last price-list question was asked about, so it is asked once. */
  quoteKey?: string;
}

const PLACE_GROUP_DEFAULTS = { factory: "Factories", warehouse: "Warehouses", branch: "Branches" } as const;

const emptyLine = (key: number): LineState => ({
  key, ingredientId: null, purchaseUnit: "", qty: "", total: "", totalTouched: false,
});

export function PurchaseOrderDialog({ branchId, prefillBranchId, open, onOpenChange, suppliers, catalog, prefillSupplierId, prefillLines, editPo, alternativeOf }: Props) {
  // One client_ref per order across retries: Save again after an answer that
  // never came is the same order, never a second one (sweep T4).
  const keys = useDialogAttemptKeys(open);
  const { t } = useTranslation();
  const keyRef = useRef(0);
  const nextKey = () => ++keyRef.current;

  const [placeId, setPlaceId] = useState<string | null>(null);
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [expected, setExpected] = useState("");
  const [reference, setReference] = useState("");
  const [supplierRef, setSupplierRef] = useState("");
  const payables = useOrgModules().includes("payables");
  const [lines, setLines] = useState<LineState[]>([]);
  const [busy, setBusy] = useState(false);

  const catalogById = useMemo(() => new Map(catalog.map((c) => [c.id, c])), [catalog]);

  // The last price paid per ingredient, for the chosen supplier (falling back
  // to any supplier's): one request per supplier, warmed by the page prefetch.
  const orgId = useOrgId();
  const lastPricesQuery = useListPurchaseLastPrices(
    orgId ?? "",
    lastPricesParams(supplierId),
    { query: { enabled: open && !!orgId, placeholderData: keepPreviousData } },
  );
  const lastPrices = lastPricesQuery.data;
  // Where it can be delivered: every live location the caller may read.
  const branchesQuery = useListBranches({ org_id: orgId ?? "" }, { query: { enabled: open && !!orgId } });
  const placeGroups = useMemo(
    () => groupPlaces(Array.isArray(branchesQuery.data) ? branchesQuery.data : []),
    [branchesQuery.data],
  );
  const lastById = useMemo(
    () => new Map((lastPrices ?? []).map((p) => [p.org_ingredient_id, p])),
    [lastPrices],
  );

  useEffect(() => {
    if (!open) return;
    setPlaceId(prefillBranchId ?? branchId ?? null);
    setSupplierId(prefillSupplierId ?? null);
    setExpected("");
    setReference("");
    setSupplierRef("");
    if (editPo) {
      setPlaceId(editPo.branch_id);
      setSupplierId(editPo.supplier_id ?? null);
      setExpected(editPo.expected_at ? businessDate(editPo.expected_at) : "");
      setReference(editPo.reference ?? "");
      setSupplierRef(editPo.supplier_ref ?? "");
      setLines(
        editPo.lines.map((l) => ({
          key: nextKey(),
          lineId: l.id,
          ingredientId: l.org_ingredient_id,
          purchaseUnit: l.purchase_unit,
          qty: String(l.quantity_ordered),
          // What the order already says stays: nothing re-defaults a saved total.
          total: piastresToEgp(l.line_cost).toFixed(2),
          totalTouched: true,
          priceSource: l.price_source === "auto" ? "auto" : "typed",
          priceLineId: l.price_line_id ?? null,
        })),
      );
    } else if (prefillLines && prefillLines.length) {
      setLines(
        prefillLines.map((p) => {
          const ing = catalogById.get(p.org_ingredient_id);
          return withEstimate({
            key: nextKey(),
            ingredientId: p.org_ingredient_id,
            purchaseUnit: p.purchase_unit ?? ing?.unit ?? "",
            qty: String(p.quantity_ordered),
            total: "",
            totalTouched: false,
          });
        }),
      );
    } else {
      setLines([emptyLine(nextKey())]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const supplierOptions = useMemo(
    () => suppliers.filter((s) => s.is_active).map((s) => ({ value: s.id, label: s.name })),
    [suppliers],
  );
  // An archived ingredient is not offered, but a line that already has one keeps its name.
  const catalogOptions = useMemo(() => catalog.map((c) => ({ value: c.id, label: c.name, hidden: !isPickable(c) })), [catalog]);

  /** Refill an untouched total: the last price paid × the quantity, else the
   *  catalog's cost for it. A total someone typed is left alone. */
  function withEstimate(l: LineState): LineState {
    if (l.totalTouched || l.priceSource === "auto") return l;
    const ing = l.ingredientId ? catalogById.get(l.ingredientId) : undefined;
    if (!ing) return { ...l, total: "" };
    const qty = parseFloat(l.qty);
    const last = lastPriceIn(lastById.get(ing.id), l.purchaseUnit || ing.unit);
    // A line bought in the item's named pack ("sack") is estimated as pack size × qty in stock units
    // (the Flutter dialog does the same).
    const inPack = !!ing.pack_unit && l.purchaseUnit === ing.pack_unit && (ing.pack_size ?? 0) > 0;
    const est = last != null
      ? lastPriceLineTotal(last, qty)
      : inPack
        ? estimateLineTotal(ing.cost_per_unit, qty * (ing.pack_size ?? 0), ing.unit, ing.unit)
        : estimateLineTotal(ing.cost_per_unit, qty, l.purchaseUnit, ing.unit);
    return { ...l, total: est != null ? piastresToEgp(est).toFixed(2) : "" };
  }

  // The last prices landing, or changing with the supplier: re-default every
  // line nobody typed a total on.
  useEffect(() => {
    if (!open) return;
    setLines((prev) => prev.map(withEstimate));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastById]);

  const setLine = (key: number, patch: Partial<LineState>) =>
    setLines((prev) => prev.map((l) => {
      if (l.key !== key) return l;
      // A new item, quantity or unit asks the price list again; a typed total is what stays typed.
      const reprice = "ingredientId" in patch || "qty" in patch || "purchaseUnit" in patch;
      const next = { ...l, ...patch };
      if (reprice && !("total" in patch)) { next.priceSource = next.totalTouched ? "typed" : null; next.priceLineId = null; next.priceRule = null; }
      if ("total" in patch && patch.totalTouched) { next.priceSource = "typed"; next.priceLineId = null; next.priceRule = null; }
      return withEstimate(next);
    }));

  // Price lists (payables on): while a line's total is untouched, ask what the
  // list says for this item, quantity, unit and supplier. A list price fills
  // the total (exact price × quantity) and is sent as "auto"; no list price
  // leaves today's last-price default. A typed total is never asked about.
  useEffect(() => {
    if (!open || !payables || !orgId || editPo) return;
    for (const l of lines) {
      const qty = parseFloat(l.qty);
      if (l.totalTouched || !l.ingredientId || !(qty > 0)) continue;
      const unit = l.purchaseUnit || catalogById.get(l.ingredientId)?.unit || "";
      const key = `${l.ingredientId}|${qty}|${unit}|${supplierId ?? ""}`;
      if (l.quoteKey === key) continue;
      const lineKey = l.key;
      setLines((prev) => prev.map((x) => (x.key === lineKey ? { ...x, quoteKey: key } : x)));
      void getPurchasePrice(orgId, { org_ingredient_id: l.ingredientId, qty, purchase_unit: unit, supplier_id: supplierId ?? undefined })
        .then((q) => {
          setLines((prev) => prev.map((x) => {
            if (x.key !== lineKey || x.quoteKey !== key || x.totalTouched) return x;
            const total = q.source === "price_list" && q.price_exact != null ? lastPriceLineTotal(q.price_exact, qty) : null;
            if (total == null) return { ...x, priceSource: null, priceLineId: null, priceRule: null };
            const rule = (q.min_qty ?? 0) > 0
              ? t("inventory.purchasing.fromQtyValue", "{{qty}} or more", { qty: `${fmtNumber(q.min_qty)} ${unit}` })
              : (q.supplier_name ?? "");
            return { ...x, total: piastresToEgp(total).toFixed(2), priceSource: "auto", priceLineId: q.price_line_id ?? null, priceRule: rule };
          }));
          // The list picks the supplier when none is chosen yet.
          if (q.source === "price_list" && q.supplier_id) setSupplierId((cur) => cur ?? q.supplier_id ?? null);
        })
        .catch(() => { /* no list answer: the last-price default stands */ });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, supplierId, open, payables, orgId]);
  const onPickIngredient = (key: number, id: string) => {
    const ing = catalogById.get(id);
    setLine(key, { ingredientId: id, purchaseUnit: ing?.unit ?? "" });
  };

  const linePiastres = (l: LineState): number => {
    const egp = parseFloat(l.total);
    return Number.isFinite(egp) && egp >= 0 ? egpToPiastres(egp) : Number.NaN;
  };

  const total = useMemo(
    () => lines.reduce((sum, l) => (Number.isFinite(linePiastres(l)) ? sum + linePiastres(l) : sum), 0),
    [lines],
  );

  /** What a started line still lacks, or null when it can go out. A blank line is not started. */
  const lineGap = (l: LineState): "ingredient" | "qty" | "total" | null => {
    const started = !!l.ingredientId || l.qty.trim() !== "" || l.total.trim() !== "";
    if (!started) return null;
    if (!l.ingredientId) return "ingredient";
    if (!(parseFloat(l.qty) > 0)) return "qty";
    if (!Number.isFinite(linePiastres(l))) return "total";
    return null;
  };
  const validLines = lines.filter(
    (l) => l.ingredientId && parseFloat(l.qty) > 0 && Number.isFinite(linePiastres(l)),
  );
  // Every started line goes out, or none: a line without its total was once
  // silently left off the order, and its supplier never asked (sweep WEB-18).
  const canSubmit = (!!placeId || !!editPo) && validLines.length > 0 && lines.every((l) => lineGap(l) === null);

  const submit = async () => {
    if (!canSubmit || (!placeId && !editPo)) return;
    const target = placeId ?? "";
    setBusy(true);
    try {
      const payloadLines: POLineInput[] = validLines.map((l) => ({
        org_ingredient_id: l.ingredientId as string,
        // Must be a real stock unit in the ingredient's measure; the backend
        // derives the pack factor from it (e.g. kg for a gram ingredient → 1000).
        purchase_unit: l.purchaseUnit || (catalogById.get(l.ingredientId as string)?.unit ?? "pcs"),
        quantity_ordered: parseFloat(l.qty),
        // The invoice total, whole piastres; the server derives the unit cost.
        line_cost: linePiastres(l),
        units_per_purchase_unit: null,
        // Where the total came from: only an org with payables on may say (the others get today's body).
        ...(payables
          ? { price_source: l.priceSource === "auto" && !l.totalTouched ? "auto" as const : "typed" as const,
              ...(l.priceSource === "auto" && !l.totalTouched && l.priceLineId ? { price_line_id: l.priceLineId } : {}) }
          : {}),
        ...(editPo && l.lineId ? { id: l.lineId } : {}),
      }));
      let expected_at: string | null = null;
      if (expected) {
        const [y, m, d] = expected.split("-").map(Number);
        if (y && m && d) expected_at = cairoDateISO(y, m - 1, d, true);
      }
      const act = {
        supplier_id: supplierId || null,
        expected_at,
        reference: reference.trim() || null,
        ...(payables && supplierRef.trim() ? { supplier_ref: supplierRef.trim() } : {}),
        ...(alternativeOf ? { alternative_of: alternativeOf.id } : {}),
        lines: payloadLines,
      };
      if (editPo) {
        await updatePurchaseOrder(editPo.id, { ...act, ...(payables ? { supplier_ref: supplierRef.trim() || null } : {}) });
        await invalidateInventory();
        toast.success(t("inventory.purchasing.saveChanges", "Save changes"));
        onOpenChange(false);
        return;
      }
      await createPurchaseOrder(target, { ...act, client_ref: keys.keyFor({ branchId: target, ...act }) });
      keys.settle({ branchId: target, ...act });
      await invalidateInventory();
      toast.success(t("inventory.purchasing.newOrder", "New purchase order"));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editPo ? t("inventory.purchasing.editOrder", "Edit order") : t("inventory.purchasing.newOrder", "New purchase order")}</DialogTitle>
          <DialogDescription>
            {alternativeOf
              ? t("inventory.purchasing.alternativeOf", "Alternative to {{ref}}", { ref: alternativeOf.ref })
              : t("inventory.purchasing.orders", "Purchase orders")}
          </DialogDescription>
        </DialogHeader>
        {editPo?.status === "to_approve" ? (
          <p className="rounded-md border bg-muted/50 px-3 py-2 text-sm" data-testid="po-edit-back-to-draft">
            {t("inventory.purchasing.editBackToDraft", "Saving sends it back to draft. Submit it again for approval.")}
          </p>
        ) : null}

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("inventory.purchasing.deliverTo", "Deliver to")}</Label>
            <Select value={placeId ?? ""} onValueChange={setPlaceId} disabled={!!editPo}>
              <SelectTrigger className="w-full" aria-label={t("inventory.purchasing.deliverTo", "Deliver to")}>
                <SelectValue placeholder={t("inventory.purchasing.deliverToPick", "Choose where it is delivered")} />
              </SelectTrigger>
              <SelectContent>
                {placeGroups.map((g) => (
                  <SelectGroup key={g.key}>
                    <SelectLabel>{t(`inventory.purchasing.placeGroups.${g.key}`, PLACE_GROUP_DEFAULTS[g.key])}</SelectLabel>
                    {g.items.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.supplier", "Supplier")}</Label>
              <Combobox options={supplierOptions} value={supplierId} onChange={setSupplierId} placeholder={t("inventory.purchasing.pickSupplier", "Select a supplier")} aria-label={t("inventory.purchasing.supplier", "Supplier")} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.expectedAt", "Expected")}</Label>
              <DatePicker dateOnly value={expected} onChange={setExpected} warnPast triggerClassName="w-full" placeholder={t("inventory.purchasing.expectedAt", "Expected")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("inventory.purchasing.reference", "Reference")} <span className="text-muted-foreground">({t("common.optional", "optional")})</span></Label>
            <Input value={reference} onChange={(e) => setReference(e.target.value)} />
          </div>
          {payables ? (
            <div className="space-y-1.5">
              <Label htmlFor="po-supplier-ref">{t("inventory.purchasing.supplierRef", "Supplier's reference")} <span className="text-muted-foreground">({t("common.optional", "optional")})</span></Label>
              <Input id="po-supplier-ref" value={supplierRef} onChange={(e) => setSupplierRef(e.target.value)} />
            </div>
          ) : null}

          <Separator />
          <div className="space-y-2">
            <Label>{t("inventory.purchasing.lines", "Lines")}</Label>
            {lines.map((l) => {
              const ing = l.ingredientId ? catalogById.get(l.ingredientId) : undefined;
              // The item's named pack ("sack") is a unit too: a Reorder draft is ordered in packs.
              const familyUnits = ing ? unitsForFamily(ing.unit) : [];
              const puOptions = ing?.pack_unit && !familyUnits.includes(ing.pack_unit) ? [...familyUnits, ing.pack_unit] : familyUnits;
              const unitCost = unitCostFromTotal(linePiastres(l), parseFloat(l.qty));
              const last = ing ? lastById.get(ing.id) : undefined;
              const lastUnit = l.purchaseUnit || ing?.unit || "";
              const lastPrice = lastPriceIn(last, lastUnit);
              return (
                <div key={l.key} className="space-y-1.5 rounded-lg border p-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <Combobox
                        options={catalogOptions}
                        value={l.ingredientId}
                        onChange={(id) => onPickIngredient(l.key, id)}
                        placeholder={t("inventory.purchasing.pickIngredient", "Pick an ingredient")}
                      />
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={() => setLines((prev) => prev.filter((x) => x.key !== l.key))} aria-label={t("common.remove", "Remove")}>
                      <X className="size-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">{t("inventory.purchasing.purchaseUnit", "Purchase unit")}</Label>
                      <Select value={l.purchaseUnit} onValueChange={(v) => setLine(l.key, { purchaseUnit: v })} disabled={!ing}>
                        <SelectTrigger className="h-8"><SelectValue placeholder="—" /></SelectTrigger>
                        <SelectContent>
                          {puOptions.map((u) => <SelectItem key={u} value={u}>{t(`units.${u}`, u)}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t("inventory.purchasing.qtyOrdered", "Ordered")}</Label>
                      <Input type="number" min="0" step="0.0001" value={l.qty} onChange={(e) => setLine(l.key, { qty: e.target.value })} className="h-8 tabular" />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`po-line-total-${l.key}`} className="text-xs">{t("inventory.purchasing.lineTotal", "Line total (EGP)")}</Label>
                      <Input
                        id={`po-line-total-${l.key}`}
                        type="number" min="0" step="0.01" inputMode="decimal"
                        aria-invalid={lineGap(l) === "total" || undefined}
                        aria-describedby={lineGap(l) ? `po-line-gap-${l.key}` : undefined}
                        value={l.total}
                        onChange={(e) => setLine(l.key, { total: e.target.value, totalTouched: true })}
                        className="h-8 tabular"
                      />
                    </div>
                  </div>
                  {/* Locked: nothing types here. It is the line total ÷ the
                      quantity, recomputed as either changes, and animates like
                      the POS charge amount when it does. */}
                  <div
                    className="flex items-center justify-between gap-3 rounded-md border border-dashed bg-muted/50 px-3 py-2"
                    title={t("inventory.purchasing.unitCostLockedHint", "Worked out from the line total ÷ the quantity. Change either to change it.")}
                  >
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Lock className="size-3.5 shrink-0" aria-hidden />
                      {t("inventory.purchasing.unitCostLocked", "Unit cost (EGP per {{unit}})", {
                        unit: l.purchaseUnit
                          ? t(`units.${l.purchaseUnit}`, l.purchaseUnit)
                          : t("inventory.purchasing.unitCostUnit", "unit"),
                      })}
                    </span>
                    <output
                      aria-readonly="true"
                      className="font-mono text-sm font-medium text-foreground"
                    >
                      <bdi>
                        <AnimatedFigure text={unitCost != null ? formatUnitCost(unitCost) : "—"} />
                      </bdi>
                    </output>
                  </div>
                  {lineGap(l) ? (
                    <p id={`po-line-gap-${l.key}`} className="text-xs text-[color-mix(in_oklab,var(--color-warning)_50%,var(--color-foreground))]">
                      {lineGap(l) === "ingredient"
                        ? t("inventory.purchasing.lineNeedsIngredient", "Pick this line's ingredient, or remove the line")
                        : lineGap(l) === "qty"
                          ? t("inventory.purchasing.lineNeedsQty", "Enter the quantity ordered")
                          : t("inventory.purchasing.lineNeedsTotal", "Enter this line's total")}
                    </p>
                  ) : null}
                  {payables && l.priceSource === "auto" && !l.totalTouched ? (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground" data-testid="po-line-price-from-list">
                      <History className="size-3.5 shrink-0" aria-hidden />
                      {t("inventory.purchasing.priceFromList", "Price list · {{rule}}", { rule: l.priceRule ?? "" })}
                    </p>
                  ) : last && lastPrice != null ? (
                    <LastPriceHint last={last} price={lastPrice} unit={lastUnit} otherSupplier={!!supplierId && last.source === "any"} />
                  ) : null}
                </div>
              );
            })}
            <Button variant="outline" size="sm" onClick={() => setLines((prev) => [...prev, emptyLine(nextKey())])}>
              <Plus className="size-4" /> {t("inventory.purchasing.addLine", "Add line")}
            </Button>
          </div>

          <SummaryLine emphasis className="border-t pt-3" label={t("inventory.purchasing.grandTotal", "Total")} value={fmtMoney(total)} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!canSubmit} onClick={() => void submit()}>{editPo ? t("inventory.purchasing.saveChanges", "Save changes") : t("inventory.purchasing.order", "Place order")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Where a line's default came from: "Last: EGP 45.00 / kg · 12 Oct 2026",
 *  plus "from another supplier" when the chosen one never sold it. */
function LastPriceHint({ last, price, unit, otherSupplier }: { last: LastPrice; price: number; unit: string; otherSupplier: boolean }) {
  const { t } = useTranslation();
  const text = t("inventory.purchasing.lastPrice", "Last: {{price}} / {{unit}} · {{date}}", {
    price: fmtMoney(price, { maxFractionDigits: 6 }),
    unit: t(`units.${unit}`, unit),
    date: fmtDate(last.received_at ?? last.ordered_at),
  });
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted-foreground" data-testid="po-line-last-price">
      <History className="size-3.5 shrink-0" aria-hidden />
      <span>
        {text}
        {otherSupplier ? ` · ${t("inventory.purchasing.lastPriceOtherSupplier", "from another supplier")}` : null}
      </span>
    </p>
  );
}
