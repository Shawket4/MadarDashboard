import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { StockTransfer } from "@/data/api/generated/models";
import { receiveTransfer } from "@/data/api/generated/api";
import { isStaleRefusal } from "@/data/api/errors";
import { fmtNumber, fmtUnit } from "@/lib/format";
import { useOrgId } from "@/hooks/use-org-id";
import { OverflowText } from "@/components/ui/overflow-text";
import { useAttemptKeys } from "@/lib/attempt-key";
import { ArchivedBadge, useArchivedIngredientIds } from "./archive";
import { invalidateInventory } from "./lib";
import { checkReceiptLine, lineOpenQty } from "./transfers-lib";
import { transferErrorMessage } from "./transfers-errors";

interface Props {
  transfer: StockTransfer | null;
  /** The org's partial-receipts switch: only then may the rest stay in transit. */
  partialReceive: boolean;
  onClose: () => void;
  onDone: (t: StockTransfer) => void;
}

const bad = "text-[color-mix(in_oklab,var(--color-destructive)_50%,var(--color-foreground))]";

/** What arrived NOW, line by line; prefilled with what is still open. */
export function TransferReceiveDialog({ transfer: tr, partialReceive, onClose, onDone }: Props) {
  const { t } = useTranslation();
  const archivedIds = useArchivedIngredientIds(useOrgId());
  const [qty, setQty] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [keepRest, setKeepRest] = useState(false);
  const [busy, setBusy] = useState(false);
  // One key per receipt (this transfer, these quantities, close or keep): a retry after a lost
  // answer carries the same key and is answered with the first receipt, never posted twice.
  const keys = useAttemptKeys();

  useEffect(() => {
    if (!tr) return;
    setQty(Object.fromEntries(tr.lines.map((l) => [l.id, String(lineOpenQty(l))])));
    setNotes({});
    setKeepRest(false);
  }, [tr]);
  if (!tr) return null;

  const rows = tr.lines.map((l) => {
    const open = lineOpenQty(l);
    const got = parseFloat(qty[l.id] ?? "");
    const ok = Number.isFinite(got) && got >= 0;
    const check = ok ? checkReceiptLine(open, got, notes[l.id]) : null;
    const arrival = check && "arrival" in check ? check.arrival : null;
    const needsNote = !!check && "refused" in check;
    const over = arrival === "over" || (needsNote && check.refused === "over_needs_note");
    const short = arrival === "short";
    return { l, open, got, ok, over, short, needsNote };
  }).filter((r) => r.open > 0 || r.l.qty_received == null);
  const valid = rows.every((r) => r.ok && !r.needsNote) && (!keepRest || rows.some((r) => r.got > 0));
  const count = rows.reduce((s, r) => s + (r.ok ? r.got : 0), 0);

  const submit = async () => {
    setBusy(true);
    const lines = rows.map((r) => ({ line_id: r.l.id, qty_received: r.got, note: (notes[r.l.id] ?? "").trim() || null }));
    const act = { transfer: tr.id, lines, close: !keepRest };
    try {
      const next = await receiveTransfer(tr.id, {
        lines,
        ...(keepRest ? { close: false } : {}),
        client_ref: keys.keyFor(act),
      });
      keys.settle(act);
      await invalidateInventory();
      toast.success(t("inventory.transfers.receivedToast", "Transfer received"));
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("inventory.transfers.receiveTitle", { ref: tr.reference, defaultValue: `Receive ${tr.reference}` })}</DialogTitle>
          <DialogDescription>{t("inventory.transfers.countWhatArrived", "Count what arrived.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {rows.map(({ l, open, ok, over, short, got, needsNote }) => {
            const before = l.qty_sent - open;
            const unit = fmtUnit(l.unit);
            return (
              <div key={l.id} className="space-y-1.5 rounded-lg border p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium"><OverflowText>{l.ingredient_name}</OverflowText>{archivedIds.has(l.org_ingredient_id) ? <ArchivedBadge /> : null}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("inventory.transfers.askedSent", {
                        asked: fmtNumber(l.qty_requested ?? l.qty_sent), sent: `${fmtNumber(l.qty_sent)} ${unit}`,
                        defaultValue: `Asked ${fmtNumber(l.qty_requested ?? l.qty_sent)} · Sent ${fmtNumber(l.qty_sent)} ${unit}`,
                      })}
                    </p>
                  </div>
                  <Input
                    type="number" inputMode="decimal" min="0" step="0.001" className="tabular w-28"
                    value={qty[l.id] ?? ""} onChange={(e) => setQty((p) => ({ ...p, [l.id]: e.target.value }))}
                    aria-label={t("inventory.transfers.received", "Received")} aria-invalid={!ok}
                  />
                </div>
                {ok && !over ? (
                  <p className={short ? `text-xs ${bad}` : "text-xs text-muted-foreground"}>
                    {short && keepRest
                      ? t("inventory.transfers.arrivedOf", { got: fmtNumber(before + got), sent: fmtNumber(l.qty_sent), open: fmtNumber(open - got), defaultValue: `${fmtNumber(before + got)} of ${fmtNumber(l.qty_sent)} arrived · ${fmtNumber(open - got)} stays in transit` })
                      : short
                        ? t("inventory.transfers.shortBy", { qty: fmtNumber(open - got), defaultValue: `Short by ${fmtNumber(open - got)}` })
                        : t("inventory.transfers.allArrived", { qty: fmtNumber(before + got), defaultValue: `All ${fmtNumber(before + got)} arrived` })}
                  </p>
                ) : null}
                {over || (short && !keepRest) ? (
                  <Input
                    value={notes[l.id] ?? ""} onChange={(e) => setNotes((p) => ({ ...p, [l.id]: e.target.value }))}
                    placeholder={over ? t("inventory.transfers.overNote", "Why did more arrive? (required)") : t("inventory.transfers.shortNote", "What happened? (optional)")}
                    aria-invalid={needsNote}
                  />
                ) : null}
              </div>
            );
          })}
          {partialReceive ? (
            <label className="flex items-start gap-3 rounded-lg bg-muted p-3 text-sm">
              <Switch checked={keepRest} onCheckedChange={setKeepRest} aria-label={t("inventory.transfers.keepRestInTransit", "Receive what arrived, keep the rest in transit")} />
              <span>
                {t("inventory.transfers.keepRestInTransit", "Receive what arrived, keep the rest in transit")}
                <span className="block text-xs text-muted-foreground">{t("inventory.transfers.keepRestHint", { ref: tr.reference, defaultValue: `${tr.reference} stays open until the rest comes or you close it.` })}</span>
              </span>
            </label>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!valid} onClick={() => void submit()}>
            {t("inventory.transfers.receiveCount", { count: fmtNumber(count), defaultValue: `Receive ${fmtNumber(count)} items` })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
