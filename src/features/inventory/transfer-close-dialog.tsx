import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { StockTransfer } from "@/data/api/generated/models";
import { closeTransfer } from "@/data/api/generated/api";
import { isStaleRefusal } from "@/data/api/errors";
import { invalidateInventory } from "./lib";
import { transferErrorMessage } from "./transfers-errors";

/** Close a part-received transfer: nothing more is coming; what is still on the way becomes a difference. */
export function TransferCloseDialog({ transfer: tr, onClose, onDone }: { transfer: StockTransfer | null; onClose: () => void; onDone: (t: StockTransfer) => void }) {
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setNote(""), [tr]);
  if (!tr) return null;

  const submit = async () => {
    setBusy(true);
    try {
      const next = await closeTransfer(tr.id, { note: note.trim() || null });
      await invalidateInventory();
      toast.success(t("inventory.transfers.closedToast", "Transfer closed"));
      onDone(next);
      onClose();
    } catch (e) {
      toast.error(transferErrorMessage(e, t));
      if (isStaleRefusal(e)) void invalidateInventory();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("inventory.transfers.closeTitle", { ref: tr.reference, defaultValue: `Close ${tr.reference}?` })}</DialogTitle>
          <DialogDescription>{t("inventory.transfers.closeHint", "Nothing more is coming. Whatever is still on the way counts as a difference.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label>{t("inventory.transfers.note", "Note")} <span className="text-muted-foreground">({t("common.optional", "optional")})</span></Label>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("common.back", "Back")}</Button>
          <Button loading={busy} onClick={() => void submit()}>{t("inventory.transfers.closeTransfer", "Close transfer")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
