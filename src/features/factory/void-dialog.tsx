import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { voidProductionOrder } from "@/data/api/generated/api";
import type { ProductionOrder } from "@/data/api/generated/models";
import { getErrorMessage, isStaleRefusal } from "@/data/api/errors";
import { fmtNumber } from "@/lib/format";
import { ltrIsolate } from "@/lib/phone";
import { invalidateFactory, unitLabel } from "./lib";

interface Props {
  order: ProductionOrder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (order: ProductionOrder) => void;
}

/** Void a completed order: posts the exact opposite, and says why (the note is required). */
export function VoidDialog({ order, open, onOpenChange, onDone }: Props) {
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setNote(""); }, [open]);
  const valid = note.trim().length > 0;

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      const next = await voidProductionOrder(order.id, { note: note.trim() });
      await invalidateFactory();
      toast.success(t("factory.status.voided", "Voided"));
      onDone(next);
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
      if (isStaleRefusal(e)) void invalidateFactory();
    } finally {
      setBusy(false);
    }
  };

  const qty = `${fmtNumber(order.good_qty ?? 0)} ${unitLabel(t, order.unit)}`;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("factory.void.title", { ref: ltrIsolate(order.reference), defaultValue: `Void ${order.reference}` })}</DialogTitle>
          <DialogDescription>
            {t("factory.void.body", { qty, defaultValue: `This posts the exact opposite of the completion: the ${qty} made leave the factory stock and the ingredients come back. It can be done within 24 hours while the output is still in stock.` })}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="void-note">{t("factory.void.note", "Why is it voided?")}</Label>
          <Textarea id="void-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button variant="destructive" loading={busy} disabled={!valid} onClick={() => void submit()}>{t("factory.void.confirm", "Void and reverse")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
