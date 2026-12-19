import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusPill } from "@/components/app/status-pill";
import { listPurchaseOrderAlternatives, submitPurchaseOrder } from "@/data/api/generated/api";
import type { PurchaseOrder } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { fmtMoney } from "@/lib/format";
import { invalidateInventory, PO_STATUS_TONES } from "./lib";
import { poRef } from "./po-send";

/** The quotes for the same need side by side, the cheapest marked; confirming one cancels the others with a note. */
export function PoAlternativesDialog({ open, onOpenChange, poId, canConfirm }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poId: string | null;
  canConfirm: boolean;
}) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<PurchaseOrder[]>([]);
  const [note, setNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !poId) return;
    setNote("");
    let live = true;
    listPurchaseOrderAlternatives(poId)
      .then((r) => { if (live) setRows(Array.isArray(r) ? r : []); })
      .catch(() => { if (live) setRows([]); });
    return () => { live = false; };
  }, [open, poId]);

  const cheapest = rows.length > 1 ? Math.min(...rows.map((r) => r.total ?? Infinity)) : null;
  const confirmable = (r: PurchaseOrder) => canConfirm && (r.status === "draft" || r.status === "to_approve");

  const confirmOne = async (r: PurchaseOrder) => {
    setBusyId(r.id);
    try {
      await submitPurchaseOrder(r.id, { cancel_alternatives_note: note.trim() || null });
      await invalidateInventory();
      toast.success(t("inventory.purchasing.orderPlaced", "Order placed"));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("inventory.purchasing.compareAlternatives", "Compare quotes")}</DialogTitle>
          <DialogDescription>{t("inventory.purchasing.alternativesCancelled", "Confirming this one cancels the other quotes with this note.")}</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{r.supplier_name ?? "—"}</span>
                  <bdi className="text-xs text-muted-foreground">{poRef(r)}</bdi>
                  <StatusPill tone={PO_STATUS_TONES[r.status] ?? "neutral"} size="sm">{t(`inventory.purchasing.statuses.${r.status}`, r.status)}</StatusPill>
                  {cheapest != null && r.total === cheapest ? <StatusPill tone="success" size="sm">{t("inventory.purchasing.cheapest", "Cheapest")}</StatusPill> : null}
                </div>
                <div className="font-mono"><bdi>{fmtMoney(r.total ?? 0)}</bdi></div>
              </div>
              {confirmable(r) ? (
                <Button size="sm" loading={busyId === r.id} onClick={() => void confirmOne(r)}>
                  {t("inventory.purchasing.confirmThis", "Confirm this one")}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="space-y-1.5">
          <Label htmlFor="po-alt-note">{t("inventory.purchasing.cancelAlternativesNote", "Note for the other quotes")}</Label>
          <Textarea id="po-alt-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.close", "Close")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
