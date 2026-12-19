/** Pick one supplier's purchase orders and bill what is left on them (`billFromOrders`). */
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/app/date-picker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { billFromOrders, useListPurchaseOrders } from "@/data/api/generated/api";
import type { SupplierDocFull } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { ALL_BRANCHES_ID } from "@/data/scope/use-scope";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { businessDate, fmtDate } from "@/lib/format";
import { invalidatePayables } from "./lib";
import { SupplierPicker } from "./parts";

const BILLABLE = new Set(["ordered", "partially_received", "received"]);

export function BillFromOrdersDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated?: (d: SupplierDocFull) => void }) {
  const { t } = useTranslation();
  const keys = useDialogAttemptKeys(open);
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [number, setNumber] = useState("");
  const [date, setDate] = useState(businessDate());
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setSupplierId(null); setPicked(new Set()); setNumber(""); setDate(businessDate()); } }, [open]);
  useEffect(() => setPicked(new Set()), [supplierId]);

  const orders = useListPurchaseOrders(ALL_BRANCHES_ID, undefined, { query: { enabled: open } });
  const mine = useMemo(() => (orders.data ?? []).filter((p) => p.supplier_id === supplierId && BILLABLE.has(p.status)), [orders.data, supplierId]);

  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const save = async () => {
    setBusy(true);
    try {
      const act = { purchase_order_ids: [...picked].sort(), supplier_number: number.trim() || null, doc_date: date || null };
      const doc = await billFromOrders(orgIdOf(), { ...act, client_ref: keys.keyFor(act) } as never);
      keys.settle(act);
      await invalidatePayables();
      toast.success(t("payables.toast.saved", "Saved."));
      onCreated?.(doc);
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  // The org is the first order's own.
  const orgIdOf = () => (orders.data ?? []).find((p) => picked.has(p.id))?.org_id ?? "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("payables.action.billFromOrders", "Bill from orders…")}</DialogTitle>
          <DialogDescription>{t("payables.field.orders", "Purchase orders")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>{t("payables.col.supplier", "Supplier")}</Label><SupplierPicker value={supplierId} onChange={setSupplierId} /></div>
          <div className="space-y-1">
            {supplierId && mine.length === 0 ? <p className="text-sm text-muted-foreground">{t("errors.codes.NOTHING_TO_BILL", "Nothing is left to bill on those orders.")}</p> : null}
            {mine.map((p) => (
              <label key={p.id} className="flex items-center gap-3 rounded-lg border p-2 text-sm">
                <Checkbox checked={picked.has(p.id)} onCheckedChange={() => toggle(p.id)} aria-label={p.reference ?? p.id} />
                <bdi className="font-medium">{p.reference ?? `#${p.id.slice(0, 8)}`}</bdi>
                <span className="text-muted-foreground">{p.branch_name ?? ""}</span>
                <span className="ms-auto text-muted-foreground">{fmtDate(p.received_at ?? p.created_at)}</span>
              </label>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="bfo-number">{t("payables.field.supplierNumber", "Supplier's invoice number")}</Label><Input id="bfo-number" value={number} onChange={(e) => setNumber(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>{t("payables.field.billDate", "Bill date")}</Label><DatePicker dateOnly value={date} onChange={setDate} triggerClassName="w-full" /></div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={picked.size === 0} onClick={() => void save()}>{t("payables.action.createBill", "Create bill")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
