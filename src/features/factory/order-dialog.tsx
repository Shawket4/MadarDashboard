import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Combobox } from "@/components/app/combobox";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { createProductionOrder, useGetProductionBom, useListBranchStock, useListProductionProducts } from "@/data/api/generated/api";
import type { ProductionOrder } from "@/data/api/generated/models";
import { getErrorMessage, isStaleRefusal } from "@/data/api/errors";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { fmtMoney, fmtNumber } from "@/lib/format";
import { ltrIsolate } from "@/lib/phone";
import { invalidateFactory, parseQty, previewTotals, scaleBomLines, shortBy, unitLabel } from "./lib";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgId: string | null;
  /** The factory location (a location of kind factory). */
  factoryId: string;
  /** Product to start on (the Plan page and the Today "Make" button). */
  defaultProductId?: string | null;
  defaultQty?: number | null;
  onDone?: (order: ProductionOrder) => void;
}

/**
 * New production order: what to make and how many. No request is needed. The
 * table previews the recipe scaled to the quantity against what the factory
 * holds; the server scales it again when it creates the order (it decides).
 */
export function OrderDialog({ open, onOpenChange, orgId, factoryId, defaultProductId, defaultQty, onDone }: Props) {
  const { t } = useTranslation();
  // One client_ref per order across retries: a create whose answer never came is the same order.
  const keys = useDialogAttemptKeys(open);
  const [productId, setProductId] = useState<string | null>(null);
  const [qty, setQty] = useState("");
  const [due, setDue] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setProductId(defaultProductId ?? null);
    setQty(defaultQty ? String(defaultQty) : "");
    setDue("");
    setNote("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const products = useListProductionProducts(orgId ?? "", { branch_id: factoryId }, { query: { enabled: open && !!orgId } });
  const makeable = useMemo(() => (products.data ?? []).filter((p) => p.active_bom), [products.data]);
  const product = makeable.find((p) => p.org_ingredient_id === productId) ?? null;
  const bomId = product?.active_bom?.id ?? "";
  const bom = useGetProductionBom(bomId, { branch_id: factoryId }, { query: { enabled: open && !!bomId } });
  const stock = useListBranchStock(factoryId, undefined, { query: { enabled: open } });
  const onHand = useMemo(() => new Map((stock.data ?? []).map((s) => [s.org_ingredient_id, s.on_hand])), [stock.data]);

  const planned = parseQty(qty);
  const bomData = bom.data;
  const lines = useMemo(
    () => (bomData && planned ? scaleBomLines(bomData.lines, planned, bomData.output_qty) : []),
    [bomData, planned],
  );
  const totals = bomData && planned ? previewTotals(lines, bomData.extra_cost_per_batch, planned, bomData.output_qty) : null;
  const valid = !!product && !!planned;

  const submit = async () => {
    if (!valid || !product || !planned) return;
    setBusy(true);
    try {
      const act = { factoryId, output_item_id: product.org_ingredient_id, planned_qty: planned, due_date: due || undefined, note: note.trim() || undefined };
      const order = await createProductionOrder(factoryId, {
        output_item_id: act.output_item_id,
        planned_qty: act.planned_qty,
        due_date: act.due_date,
        note: act.note,
        client_ref: keys.keyFor(act),
      });
      keys.settle(act);
      await invalidateFactory();
      toast.success(t("factory.orders.created", { ref: ltrIsolate(order.reference), defaultValue: `${order.reference} created` }));
      onDone?.(order);
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
      if (isStaleRefusal(e)) void invalidateFactory();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("factory.create.title", "New production order")}</DialogTitle>
          <DialogDescription>{t("factory.create.hint", "Choose what to make and how many. No request is needed.")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("factory.create.product", "Product")}</Label>
            <Combobox
              value={productId}
              onChange={setProductId}
              options={makeable.map((p) => ({ value: p.org_ingredient_id, label: p.name, keywords: p.category_name ?? undefined }))}
              placeholder={t("factory.create.product", "Product")}
            />
            {!products.isLoading && !makeable.length ? (
              <p className="text-xs text-muted-foreground">{t("factory.create.noBom", "This product has no active recipe yet. Set one in Products and BOMs.")}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="po-qty">{t("factory.create.quantity", "Quantity")}</Label>
              <div className="flex items-center gap-2">
                <Input id="po-qty" type="number" inputMode="decimal" min="0" step="0.001" value={qty} onChange={(e) => setQty(e.target.value)} className="tabular" />
                {product ? <span className="text-sm text-muted-foreground">{unitLabel(t, product.unit)}</span> : null}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="po-due">{t("factory.create.due", "Due")}</Label>
              <Input id="po-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            </div>
          </div>

          <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{t("factory.factoryStock", "Factory stock")}</span>
            {" · "}
            {t("factory.create.forStockHint", "The output goes into the factory's own stock. Requests are filled from it later.")}
          </p>

          {bomData && planned ? (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr>
                    <th className="p-2 text-start font-medium">{t("factory.create.ingredientCol", { version: bomData.version, defaultValue: `Ingredient (recipe version ${bomData.version})` })}</th>
                    <th className="p-2 text-end font-medium">{t("factory.create.needed", "Needed")}</th>
                    <th className="p-2 text-end font-medium">{t("factory.create.onHand", "On hand")}</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l) => {
                    const have = onHand.get(l.org_ingredient_id);
                    const short = shortBy(l.needed, have ?? 0);
                    return (
                      <tr key={l.org_ingredient_id} className="border-t">
                        <td className="p-2">{l.name}</td>
                        <td className="tabular p-2 text-end">{fmtNumber(l.needed)} {unitLabel(t, l.unit)}</td>
                        <td className="tabular p-2 text-end">
                          {fmtNumber(have ?? 0)} {unitLabel(t, l.unit)}
                          {short > 0 ? (
                            <span className="ms-1 text-[color-mix(in_oklab,var(--color-destructive)_50%,var(--color-foreground))]">
                              · {t("factory.create.shortBy", { qty: `${fmtNumber(short)} ${unitLabel(t, l.unit)}`, defaultValue: `short ${fmtNumber(short)} ${unitLabel(t, l.unit)}` })}
                            </span>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}

          {totals ? (
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">{t("factory.create.ingredients", "Ingredients")}</dt><dd className="tabular">{fmtMoney(totals.ingredients)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">{t("factory.create.extraCost", "Extra cost (gas and labour)")}</dt><dd className="tabular">{fmtMoney(totals.extra)}</dd></div>
              <div className="flex justify-between font-medium"><dt>{t("factory.create.plannedBatchCost", "Planned batch cost")}</dt><dd className="tabular">{fmtMoney(totals.batch)}</dd></div>
            </dl>
          ) : null}

          <div className="space-y-1.5">
            <Label>{t("factory.create.note", "Note")} <span className="text-muted-foreground">({t("common.optional", "optional")})</span></Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("factory.create.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!valid} onClick={() => void submit()}>{t("factory.create.submit", "Create order")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
