import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { CreateReturnRequest, GoodsReceipt, ReturnLineInput } from "@/data/api/generated/models";
import {
  createReturn, useGetPurchaseOrder, useListCatalog, useListPoReceipts, useListPurchaseOrders,
} from "@/data/api/generated/api";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { getErrorMessage } from "@/data/api/errors";
import { useOrgId } from "@/hooks/use-org-id";
import { fmtDateTime, fmtMoney, fmtNumber, fmtUnit } from "@/lib/format";
import { invalidateInventory } from "./lib";
import { NIL_UUID, deliveriesOf, lineUnitCost, returnValue, returnableQty } from "./price-lines";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The scoped location; null/absent under "All branches" (every readable location's orders are offered). */
  branchId?: string | null;
  /** Start from this order (its receipts); absent = pick one. */
  poId?: string | null;
}

const RETURNABLE_STATUSES = ["received", "partially_received"];

/** A parsed quantity > 0, else NaN. */
const parseQty = (s: string): number => {
  const n = Number(s.trim());
  return s.trim() !== "" && Number.isFinite(n) && n > 0 ? n : Number.NaN;
};

/**
 * A return to the supplier, from one delivery: the quantity per line is capped at what
 * that delivery brought minus what earlier returns took, at that delivery's cost. For
 * credit (default) Madar prepares a debit note; for replacement the order line reopens.
 */
export function ReturnDialog({ open, onOpenChange, branchId, poId }: Props) {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const keys = useDialogAttemptKeys(open);

  const [pickedPo, setPickedPo] = useState<string | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [qtys, setQtys] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [forCredit, setForCredit] = useState(true);
  const [busy, setBusy] = useState(false);

  const activePoId = poId ?? pickedPo;

  useEffect(() => {
    if (!open) return;
    setPickedPo(null);
    setReceiptId(null);
    setQtys({});
    setReason("");
    setForCredit(true);
  }, [open, poId]);

  const orders = useListPurchaseOrders(branchId || NIL_UUID, undefined, { query: { enabled: open && !poId } });
  const returnable = useMemo(
    () => (orders.data ?? []).filter((o) => RETURNABLE_STATUSES.includes(o.status)),
    [orders.data],
  );
  const fullPo = useGetPurchaseOrder(poId ?? "", { query: { enabled: open && !!poId } });
  const po = poId ? fullPo.data : returnable.find((o) => o.id === pickedPo);

  const receiptsQuery = useListPoReceipts(activePoId ?? "", { query: { enabled: open && !!activePoId } });
  const deliveries = useMemo(
    () => deliveriesOf(receiptsQuery.data).filter((r) => r.lines.some((l) => returnableQty(l) > 0)),
    [receiptsQuery.data],
  );
  const catalog = useListCatalog(orgId ?? "", undefined, { query: { enabled: open && !!orgId } });
  const unitOf = useMemo(() => new Map((catalog.data ?? []).map((c) => [c.id, c.unit])), [catalog.data]);

  // One delivery to choose from needs no choosing.
  useEffect(() => {
    if (open && deliveries.length === 1 && !receiptId) setReceiptId(deliveries[0].id);
  }, [open, deliveries, receiptId]);

  const receipt: GoodsReceipt | undefined = deliveries.find((r) => r.id === receiptId);
  const lines = useMemo(() => (receipt?.lines ?? []).filter((l) => returnableQty(l) > 0), [receipt]);

  const picked = lines
    .map((l) => ({ l, qty: parseQty(qtys[l.id] ?? "") }))
    .filter((x) => Number.isFinite(x.qty));
  const overCap = lines.some((l) => {
    const q = parseQty(qtys[l.id] ?? "");
    return Number.isFinite(q) && q > returnableQty(l);
  });
  const totalValue = picked.reduce((s, x) => s + returnValue(x.l, x.qty), 0);
  const unitFor = (id: string) => fmtUnit(unitOf.get(id));
  const qtyLabel = picked.length === 1
    ? `${fmtNumber(picked[0].qty)} ${unitFor(picked[0].l.org_ingredient_id)}`.trim()
    : t("inventory.purchasing.itemsCount", "{{count}} items", { count: picked.length });
  const canSubmit = !!receipt && !!po && picked.length > 0 && !overCap;

  const submit = async () => {
    if (!canSubmit || !receipt || !po) return;
    setBusy(true);
    try {
      const body: Omit<CreateReturnRequest, "client_ref"> = {
        purchase_order_id: po.id,
        supplier_id: po.supplier_id ?? null,
        reason: reason.trim() || null,
        for_credit: forCredit,
        lines: picked.map<ReturnLineInput>((x) => ({
          org_ingredient_id: x.l.org_ingredient_id,
          // Base stock units, as the endpoint takes them.
          quantity: x.qty,
          receipt_line_id: x.l.id,
        })),
      };
      const act = { branchId: po.branch_id, receiptId: receipt.id, ...body };
      await createReturn(po.branch_id, { ...body, client_ref: keys.keyFor(act) });
      keys.settle(act);
      await invalidateInventory();
      toast.success(t("inventory.purchasing.returnRecorded", "Return recorded"));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const supplierName = po?.supplier_name ?? "—";
  const receiptWhen = (r: GoodsReceipt) => fmtDateTime(r.received_at);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {po ? t("inventory.purchasing.returnTo", "Return to {{supplier}}", { supplier: supplierName }) : t("inventory.purchasing.newReturn", "New return")}
          </DialogTitle>
          <DialogDescription>
            {receipt
              ? t("inventory.purchasing.fromDelivery", "From the delivery of {{when}}", { when: receiptWhen(receipt) })
              : t("inventory.purchasing.returns", "Returns")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {!poId ? (
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.pickOrder", "Pick the order")}</Label>
              <Select value={pickedPo ?? ""} onValueChange={(v) => { setPickedPo(v); setReceiptId(null); setQtys({}); }}>
                <SelectTrigger className="w-full" aria-label={t("inventory.purchasing.pickOrder", "Pick the order")}>
                  <SelectValue placeholder={t("inventory.purchasing.pickOrder", "Pick the order")} />
                </SelectTrigger>
                <SelectContent>
                  {returnable.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {`${o.reference || `#${o.id.slice(0, 8)}`} · ${o.supplier_name ?? "—"}${o.branch_name ? ` · ${o.branch_name}` : ""}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!orders.isLoading && returnable.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t("inventory.purchasing.noReturnableOrders", "No received orders to return from.")}</p>
              ) : null}
            </div>
          ) : null}

          {activePoId && receiptsQuery.isLoading ? <Skeleton className="h-16 w-full" /> : null}

          {activePoId && !receiptsQuery.isLoading && deliveries.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("inventory.purchasing.nothingToReturn", "Nothing left to return from this order.")}</p>
          ) : null}

          {deliveries.length > 1 ? (
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.pickDelivery", "Pick the delivery")}</Label>
              <Select value={receiptId ?? ""} onValueChange={(v) => { setReceiptId(v); setQtys({}); }}>
                <SelectTrigger className="w-full" aria-label={t("inventory.purchasing.pickDelivery", "Pick the delivery")}>
                  <SelectValue placeholder={t("inventory.purchasing.pickDelivery", "Pick the delivery")} />
                </SelectTrigger>
                <SelectContent>
                  {deliveries.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {t("inventory.purchasing.fromDelivery", "From the delivery of {{when}}", { when: receiptWhen(r) })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {receipt ? (
            <div className="space-y-2">
              {lines.map((l) => {
                const max = returnableQty(l);
                const cost = lineUnitCost(l);
                const q = parseQty(qtys[l.id] ?? "");
                const over = Number.isFinite(q) && q > max;
                return (
                  <div key={l.id} className="space-y-1.5 rounded-lg border p-2" data-testid="return-line">
                    <div className="flex items-center gap-3">
                      <span className="flex-1 font-medium">{l.ingredient_name}</span>
                      <Input
                        type="number" min="0" max={max} step="0.001"
                        aria-label={`${t("inventory.purchasing.returned", "Returned")} · ${l.ingredient_name}`}
                        aria-invalid={over || undefined}
                        value={qtys[l.id] ?? ""}
                        onChange={(e) => setQtys((prev) => ({ ...prev, [l.id]: e.target.value }))}
                        className="h-8 w-28 tabular"
                      />
                      <span className="w-10 text-xs text-muted-foreground">{unitFor(l.org_ingredient_id)}</span>
                    </div>
                    <p className={`text-xs ${over ? "text-destructive" : "text-muted-foreground"}`}>
                      {t("inventory.purchasing.canReturnUpTo", "Can return up to {{qty}} · at that delivery's cost, {{cost}}", {
                        qty: `${fmtNumber(max)} ${unitFor(l.org_ingredient_id)}`.trim(),
                        cost: fmtMoney(cost, { maxFractionDigits: 6 }),
                      })}
                    </p>
                  </div>
                );
              })}

              <div className="space-y-1.5">
                <Label htmlFor="return-reason">{t("inventory.purchasing.reason", "Reason")}</Label>
                <Input id="return-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
              </div>

              <fieldset className="space-y-2" aria-label={t("inventory.purchasing.outcome", "Outcome")}>
                <label className="flex cursor-pointer items-start gap-2 rounded-lg border p-3">
                  <input type="radio" name="return-outcome" className="mt-1" checked={forCredit} onChange={() => setForCredit(true)} />
                  <span>
                    <span className="block text-sm font-medium">{t("inventory.purchasing.forCredit", "Return for credit")}</span>
                    <span className="block text-xs text-muted-foreground">
                      {t("inventory.purchasing.forCreditHint", "Madar prepares a debit note for {{amount}}.", { amount: fmtMoney(totalValue) })}
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2 rounded-lg border p-3">
                  <input type="radio" name="return-outcome" className="mt-1" checked={!forCredit} onChange={() => setForCredit(false)} />
                  <span>
                    <span className="block text-sm font-medium">{t("inventory.purchasing.forReplacement", "Return for replacement")}</span>
                    <span className="block text-xs text-muted-foreground">
                      {t("inventory.purchasing.forReplacementHint", "The order line reopens so the supplier delivers again.")}
                    </span>
                  </span>
                </label>
              </fieldset>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!canSubmit} onClick={() => void submit()}>
            {t("inventory.purchasing.returnQty", "Return {{qty}}", { qty: picked.length ? qtyLabel : "" }).trim()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
