import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TransferDifference } from "@/data/api/generated/models";
import { resolveTransferDifference } from "@/data/api/generated/api";
import { isStaleRefusal } from "@/data/api/errors";
import { fmtDateTime, fmtMoney, fmtNumber, fmtUnit } from "@/lib/format";
import { invalidateInventory } from "./lib";
import { resolutionsFor, settleValid, signedQty, type ChargedTo, type Resolution } from "./transfers-lib";
import { transferErrorMessage } from "./transfers-errors";

const KEY: Record<Resolution, string> = {
  loss: "loss", resend: "resend", not_sent: "notSent", sender_correction: "senderCorrection", keep: "keep",
};
const CHARGES: ChargedTo[] = ["source", "destination", "carrier"];

/** "Settle the difference": the way it ends, who pays a loss, an optional note. Source side, `.approve`. */
/** Who closed the transfer (`closed_by_name`, added in D1; read structurally so an older generated client compiles). */
const closerOf = (d: TransferDifference): string | null => (d as TransferDifference & { closed_by_name?: string | null }).closed_by_name ?? null;

export function TransferSettleDialog({ difference: d, closedBy, onClose, onDone }: {
  difference: TransferDifference | null;
  /** Who closed the transfer, for the context line when the row doesn't say. */
  closedBy?: string;
  onClose: () => void;
  onDone?: (d: TransferDifference) => void;
}) {
  const { t } = useTranslation();
  const [resolution, setResolution] = useState<Resolution | null>(null);
  const [charged, setCharged] = useState<ChargedTo | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setResolution(null); setCharged(null); setNote(""); }, [d]);
  if (!d) return null;

  const diff = d.difference;
  const valid = settleValid(diff, resolution, charged);
  const cost = fmtMoney(d.value != null ? Math.abs(d.value) : null);
  const qtyWord = `${fmtNumber(Math.abs(diff))} ${fmtUnit(d.unit)}`;

  const submit = async () => {
    if (!resolution) return;
    setBusy(true);
    try {
      const next = await resolveTransferDifference(d.line_id, {
        resolution,
        charged_to: resolution === "loss" ? charged : null,
        note: note.trim() || null,
      });
      await invalidateInventory();
      toast.success(t("inventory.transfers.settledToast", "Difference settled"));
      onDone?.(next);
      onClose();
    } catch (e) {
      toast.error(transferErrorMessage(e, t));
      if (isStaleRefusal(e)) void invalidateInventory();
    } finally {
      setBusy(false);
    }
  };

  const hint = (r: Resolution): string => {
    const k = `inventory.transfers.resolution.${KEY[r]}Hint`;
    const vars = { qty: qtyWord, from: d.source_branch_name, cost };
    const fb: Record<Resolution, string> = {
      loss: "Broken or missing. Charge it to the sender, the receiver or the driver.",
      resend: `Creates a new transfer for the ${qtyWord} missing.`,
      not_sent: `A counting slip when sending. It goes back into ${d.source_branch_name}'s stock at ${cost}.`,
      sender_correction: `More was sent than recorded. The extra leaves ${d.source_branch_name}'s stock at ${cost}, so the company total adds up.`,
      keep: "No stock change. The line stays flagged.",
    };
    return t(k, { ...vars, defaultValue: fb[r] });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("inventory.transfers.settleTitle", "Settle the difference")}</DialogTitle>
          <DialogDescription>
            {t("inventory.transfers.settleContext", {
              ref: d.reference, from: d.source_branch_name, to: d.destination_branch_name,
              name: closedBy ?? closerOf(d) ?? "—", time: fmtDateTime(d.closed_at),
              defaultValue: `${d.reference} · ${d.source_branch_name} → ${d.destination_branch_name}. Closed at ${fmtDateTime(d.closed_at)}.`,
            })}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="rounded-lg border p-3 text-sm">
            <p className="font-medium">{d.ingredient_name}</p>
            <p className="text-xs text-muted-foreground">
              {t("inventory.transfers.sentReceived", {
                sent: fmtNumber(d.qty_sent), received: fmtNumber(d.qty_received),
                defaultValue: `Sent ${fmtNumber(d.qty_sent)} · Received ${fmtNumber(d.qty_received)}`,
              })}
            </p>
            <p className="tabular text-xs">{signedQty(diff, d.unit)} · {fmtMoney(d.value, { signed: true })}</p>
          </div>

          <div role="radiogroup" className="space-y-2">
            {resolutionsFor(diff).map((r) => (
              <label key={r} className="flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm has-[:checked]:border-primary">
                <input type="radio" name="resolution" className="mt-1" checked={resolution === r} onChange={() => setResolution(r)} />
                <span className="flex-1">
                  <span className="font-medium">
                    {t(`inventory.transfers.resolution.${KEY[r]}`, { from: d.source_branch_name, defaultValue: { loss: "Lost on the way", resend: "Send it again", not_sent: `Never left ${d.source_branch_name}`, sender_correction: "Sender's count", keep: "Keep, flagged" }[r] })}
                  </span>
                  <span className="block text-xs text-muted-foreground">{hint(r)}</span>
                  {r === "loss" && resolution === "loss" ? (
                    <span className="mt-2 flex flex-wrap items-center gap-3">
                      <span className="text-xs font-medium">{t("inventory.transfers.chargedToLabel", "Charge to")}</span>
                      {CHARGES.map((c) => (
                        <label key={c} className="flex items-center gap-1.5 text-xs">
                          <input type="radio" name="charged" checked={charged === c} onChange={() => setCharged(c)} />
                          {t(`inventory.transfers.chargedTo.${c}`, { source: "Sender", destination: "Receiver", carrier: "Driver" }[c])}
                        </label>
                      ))}
                    </span>
                  ) : null}
                </span>
              </label>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label>{t("inventory.transfers.note", "Note")} <span className="text-muted-foreground">({t("common.optional", "optional")})</span></Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
          <p className="text-xs text-muted-foreground">{t("inventory.transfers.needsApproverRight", "Needs the approver right")}</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!valid} onClick={() => void submit()}>{t("inventory.transfers.settleButton", "Settle difference")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
