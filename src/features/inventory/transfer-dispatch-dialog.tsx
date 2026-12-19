import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { StockTransfer } from "@/data/api/generated/models";
import { dispatchTransfer } from "@/data/api/generated/api";
import { isStaleRefusal } from "@/data/api/errors";
import { fmtMoney, fmtNumber, fmtUnit, getActiveTz } from "@/lib/format";
import { fromZonedInput } from "@/lib/zoned-input";
import { DateTimeField } from "@/features/staff/date-time-field";
import { OverflowText } from "@/components/ui/overflow-text";
import { invalidateInventory } from "./lib";
import { buildDispatchBody, checkDispatchLine, lineValue } from "./transfers-lib";
import { transferErrorMessage } from "./transfers-errors";

interface Props {
  transfer: StockTransfer | null;
  onClose: () => void;
  onDone: (t: StockTransfer) => void;
}

/** "Send {ref}": per-line quantity (never more than accepted; less needs a note) and an optional expected arrival. */
export function TransferDispatchDialog({ transfer: tr, onClose, onDone }: Props) {
  const { t } = useTranslation();
  const [qty, setQty] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [expected, setExpected] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!tr) return;
    setQty(Object.fromEntries(tr.lines.map((l) => [l.id, String(l.qty_sent)])));
    setNotes({});
    setExpected("");
  }, [tr]);
  if (!tr) return null;

  const rows = tr.lines.map((l) => {
    const got = parseFloat(qty[l.id] ?? "");
    const refusal = checkDispatchLine(l.qty_sent, got, notes[l.id]);
    return { l, got, refusal };
  });
  const valid = rows.every((r) => r.refusal === null) && rows.some((r) => r.got > 0);
  const unchanged = rows.every((r) => r.got === r.l.qty_sent);
  const costed = rows.filter((r) => r.l.unit_cost != null);
  const total = unchanged && tr.value != null
    ? tr.value
    : costed.length ? costed.reduce((s, r) => s + (lineValue({ qty_sent: r.got || 0, unit_cost: r.l.unit_cost }) ?? 0), 0) : null;

  const submit = async () => {
    setBusy(true);
    try {
      const expectedAt = expected ? fromZonedInput(expected, getActiveTz()) : null;
      const body = buildDispatchBody(tr.lines.map((l) => ({ id: l.id, planned: l.qty_sent })), qty, notes, expectedAt);
      // No body = today's plain dispatch.
      const next = body ? await dispatchTransfer(tr.id, body) : await dispatchTransfer(tr.id);
      await invalidateInventory();
      toast.success(t("inventory.transfers.dispatchedToast", "Transfer sent"));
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
          <DialogTitle>{t("inventory.transfers.sendTitle", { ref: tr.reference, defaultValue: `Send ${tr.reference}` })}</DialogTitle>
          <DialogDescription>
            {t("inventory.transfers.dispatchConsequenceTo", {
              from: tr.source_branch_name, to: tr.destination_branch_name,
              defaultValue: `The stock leaves ${tr.source_branch_name} now and is in transit until ${tr.destination_branch_name} receives it.`,
            })}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {rows.map(({ l, refusal }) => {
            const less = refusal === "less_needs_note" || (parseFloat(qty[l.id] ?? "") < l.qty_sent && refusal === null);
            return (
              <div key={l.id} className="space-y-1.5 rounded-lg border p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <OverflowText as="p" className="text-sm font-medium">{l.ingredient_name}</OverflowText>
                    <p className="text-xs text-muted-foreground">
                      {t("inventory.transfers.acceptedOnHand", {
                        qty: `${fmtNumber(l.qty_sent)} ${fmtUnit(l.unit)}`,
                        onHand: l.source_on_hand != null ? `${fmtNumber(l.source_on_hand)} ${fmtUnit(l.unit)}` : "—",
                        defaultValue: `Accepted ${fmtNumber(l.qty_sent)} ${fmtUnit(l.unit)} · On hand ${l.source_on_hand != null ? `${fmtNumber(l.source_on_hand)} ${fmtUnit(l.unit)}` : "—"}`,
                      })}
                    </p>
                  </div>
                  <Input
                    type="number" inputMode="decimal" min="0" step="0.001" max={l.qty_sent} className="tabular w-28"
                    value={qty[l.id] ?? ""} onChange={(e) => setQty((p) => ({ ...p, [l.id]: e.target.value }))}
                    aria-label={t("inventory.transfers.sent", "Sent")} aria-invalid={refusal !== null}
                  />
                </div>
                {refusal === "more" ? (
                  <p className="text-xs text-[color-mix(in_oklab,var(--color-destructive)_50%,var(--color-foreground))]">{t("inventory.transfers.errors.dispatchMore", "You can't send more than was accepted.")}</p>
                ) : null}
                {less ? (
                  <Input
                    value={notes[l.id] ?? ""} onChange={(e) => setNotes((p) => ({ ...p, [l.id]: e.target.value }))}
                    placeholder={t("inventory.transfers.lessNote", "Why are you sending less? (required)")} aria-invalid={refusal === "less_needs_note"}
                  />
                ) : null}
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground">{t("inventory.transfers.sendLessHint", "You can send less than accepted, with a note. Never more.")}</p>
          <div className="space-y-1.5">
            <Label>{t("inventory.transfers.expectedArrival", "Expected arrival")} <span className="text-muted-foreground">({t("common.optional", "optional")})</span></Label>
            <DateTimeField value={expected} onChange={setExpected} />
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t("inventory.transfers.valueAtCost", "Value at cost")}</span>
            <span className="tabular font-medium">{fmtMoney(total)}</span>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!valid} onClick={() => void submit()}>{t("inventory.transfers.sendNow", "Send now")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
