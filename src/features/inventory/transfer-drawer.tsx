import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { ArrowRight, Ban, Check, PackageCheck, Pencil, Scale, Send, X, XCircle } from "lucide-react";
import { toast } from "@/components/ui/toast";

import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatusPill } from "@/components/app/status-pill";
import { useAuthzAt } from "@/data/authz/use-authz";
import type { Branch, StockTransfer, TransferDifference } from "@/data/api/generated/models";
import { acceptTransfer, cancelStockTransfer, declineTransfer } from "@/data/api/generated/api";
import { useConfirm } from "@/components/app/confirm-dialog";
import { isStaleRefusal } from "@/data/api/errors";
import { fmtMoney, fmtNumber, fmtUnit } from "@/lib/format";
import { rules } from "@/lib/rules";
import { invalidateInventory } from "./lib";
import { approvalCaptionKey, hasReceipt, lineOpenQty, lineValue, transferActionsV2, transferPill, transferPillLabel } from "./transfers-lib";
import { useTransferSettings } from "./transfers-settings";
import { TransferDispatchDialog } from "./transfer-dispatch-dialog";
import { TransferReceiveDialog } from "./transfer-receive-dialog";
import { TransferCloseDialog } from "./transfer-close-dialog";
import { TransferSettleDialog } from "./transfer-settle-dialog";
import { TransferTimeline } from "./transfer-timeline";
import { KindIcon } from "./transfers-columns";
import { transferErrorMessage } from "./transfers-errors";
import { TransferDialog, type TransferDialogMode } from "./transfer-dialog";
import { ArchivedBadge, useArchivedIngredientIds } from "./archive";
import { useOrgId } from "@/hooks/use-org-id";

interface Props {
  transfer: StockTransfer | null;
  onOpenChange: (open: boolean) => void;
  onChanged: (t: StockTransfer) => void;
  branches: Branch[];
  myBranchIds: Set<string>;
}

export function transferStatusLabel(t: TFunction, status: string) {
  const labels: Record<string, string> = {
    requested: t("inventory.transfers.status.requested", "Requested"),
    draft: t("inventory.transfers.status.draft", "Draft"),
    dispatched: t("inventory.transfers.status.dispatched", "In transit"),
    received: t("inventory.transfers.status.received", "Received"),
    cancelled: t("inventory.transfers.status.cancelled", "Cancelled"),
  };
  return labels[status] ?? status;
}

/** One transfer: its lines, who did what, and the next step for this person. */
export function TransferDrawer({ transfer: tr, onOpenChange, onChanged, branches, myBranchIds }: Props) {
  const { t, i18n } = useTranslation();
  // The same rule as the order and till sheets: the drawer opens from the reading end.
  const side = i18n.dir() === "rtl" ? "left" : "right";
  const archivedIds = useArchivedIngredientIds(useOrgId());
  const settings = useTransferSettings();
  // Each step is checked at its side's location, so read what's held at each.
  const atSource = useAuthzAt(tr?.source_branch_id);
  const atDest = useAuthzAt(tr?.destination_branch_id);
  const [dialog, setDialog] = useState<TransferDialogMode | null>(null);
  const [receiving, setReceiving] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [closingOut, setClosingOut] = useState(false);
  const [settling, setSettling] = useState<TransferDifference | null>(null);
  const [closing, setClosing] = useState<"decline" | "cancel" | null>(null);
  const [accepting, setAccepting] = useState(false);
  const confirm = useConfirm();

  if (!tr) return <Sheet open={false} onOpenChange={onOpenChange} />;
  // An offer (the sender proposed it) is answered as it stands: Accept or Decline. The receiver
  // never edits its lines, sends it, or reads the sender's stock.
  const offer = tr.status === "requested" && tr.initiated_by === "source";
  const acceptOffer = async () => {
    const ok = await confirm({
      title: t("inventory.transfers.acceptOfferTitle", "Accept offer"),
      description: t("inventory.transfers.acceptOfferHint", "Accepting fixes the quantities. The sender then prepares and sends them."),
      confirmLabel: t("inventory.transfers.accept", "Accept"),
    });
    if (!ok) return;
    setAccepting(true);
    try {
      const next = await acceptTransfer(tr.id, {});
      await invalidateInventory();
      toast.success(t("inventory.transfers.acceptedToast", "Transfer accepted"));
      onChanged(next);
    } catch (e) {
      toast.error(transferErrorMessage(e, t));
      if (isStaleRefusal(e)) void invalidateInventory();
    } finally {
      setAccepting(false);
    }
  };
  const actions = transferActionsV2(tr, myBranchIds, (cap, at) => (at === tr.source_branch_id ? atSource : atDest).can(cap), settings);
  const pill = transferPill(tr);
  const received = tr.status === "received" || hasReceipt(tr);
  const planning = tr.status === "requested" || tr.status === "draft";
  const askedCol = tr.lines.some((l) => l.qty_requested != null);
  const cost = (q: number | null | undefined, c: number | null | undefined) => (q != null && c != null ? Math.round(q * c) : null);
  const receivedValue = tr.lines.reduce((s, l) => s + (cost(l.qty_received, l.unit_cost) ?? 0), 0);
  const backValue = (tr.differences ?? []).filter((d) => d.resolution === "not_sent").reduce((s, d) => s + Math.abs(d.value ?? 0), 0);
  const openDiffs = (tr.differences ?? []).filter((d) => d.state === "open");
  const limitKey = planning ? approvalCaptionKey(tr.value, settings.transfer_approve_over) : null;

  const loss = tr.status === "received"
    ? tr.lines.reduce((sum, l) => (l.unit_cost != null && l.qty_received != null ? sum + rules.line_cost(l.qty_received - l.qty_sent, l.unit_cost) : sum), 0)
    : 0;
  const pillLabel = transferPillLabel(t, tr);
  const colHead = "py-2 font-medium";

  return (
    <>
      <Sheet open={!!tr} onOpenChange={onOpenChange}>
        <SheetContent side={side} className="flex w-full flex-col gap-0 sm:max-w-lg">
          <SheetHeader>
            <SheetTitle className="flex flex-wrap items-center gap-2">
              <span className="font-mono">{tr.reference}</span>
              <StatusPill popOn={pill.key} tone={pill.tone}>{pillLabel}</StatusPill>
              {tr.status === "dispatched" && hasReceipt(tr) ? (
                <StatusPill tone="accent">{t("inventory.transfers.status.partReceived", "Part received")}</StatusPill>
              ) : null}
            </SheetTitle>
            <SheetDescription className="flex items-center gap-1.5">
              <KindIcon kind={tr.source_kind} className="size-3.5" />
              {tr.source_branch_name}
              <ArrowRight className="size-3.5 rtl:rotate-180" />
              <KindIcon kind={tr.destination_kind} className="size-3.5" />
              {tr.destination_branch_name}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="min-h-0 flex-1 px-4">
            <div className="space-y-5 pb-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className={`${colHead} text-start`}>{t("inventory.transfers.ingredient", "Ingredient")}</th>
                    {askedCol || tr.status === "requested" ? <th className={`${colHead} text-end`}>{t("inventory.transfers.asked", "Asked")}</th> : null}
                    {tr.status !== "requested" ? <th className={`${colHead} text-end`}>{t("inventory.transfers.sent", "Sent")}</th> : null}
                    {received ? <th className={`${colHead} text-end`}>{t("inventory.transfers.received", "Received")}</th> : null}
                    {planning && tr.status === "draft" ? <th className={`${colHead} text-end`}>{t("inventory.transfers.value", "Value")}</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {tr.lines.map((l) => {
                    const diff = l.qty_received != null ? l.qty_received - l.qty_sent : 0;
                    const open = tr.status === "dispatched" && hasReceipt(tr) ? lineOpenQty(l) : 0;
                    const v = lineValue(l);
                    return (
                      <tr key={l.id} className="border-b last:border-0">
                        <td className="py-2">
                          <span className="inline-flex flex-wrap items-center gap-2"><span className="font-medium">{l.ingredient_name}</span>{archivedIds.has(l.org_ingredient_id) ? <ArchivedBadge /> : null}</span>
                          {l.note ? <span className="block text-xs text-muted-foreground">{l.note}</span> : null}
                          {planning && l.source_on_hand != null ? (
                            <span className="block text-xs text-muted-foreground">
                              {t("inventory.transfers.onHandHere", { qty: `${fmtNumber(l.source_on_hand)} ${fmtUnit(l.unit)}`, defaultValue: `On hand here: ${fmtNumber(l.source_on_hand)} ${fmtUnit(l.unit)}` })}
                            </span>
                          ) : null}
                        </td>
                        {askedCol || tr.status === "requested" ? (
                          <td className="tabular py-2 text-end">{fmtNumber(l.qty_requested ?? l.qty_sent)} {fmtUnit(l.unit)}</td>
                        ) : null}
                        {tr.status !== "requested" ? <td className="tabular py-2 text-end">{fmtNumber(l.qty_sent)} {fmtUnit(l.unit)}</td> : null}
                        {received ? (
                          <td className="tabular py-2 text-end">
                            {fmtNumber(l.qty_received ?? 0)} {fmtUnit(l.unit)}
                            {open > 0 ? (
                              <span className="block text-xs text-muted-foreground">{t("inventory.transfers.onTheWayQty", { qty: fmtNumber(open), defaultValue: `${fmtNumber(open)} on the way` })}</span>
                            ) : Math.abs(diff) > 1e-9 && tr.status === "received" ? (
                              <span className={diff < 0 ? "block text-xs text-[color-mix(in_oklab,var(--color-destructive)_50%,var(--color-foreground))]" : "block text-xs text-[color-mix(in_oklab,var(--color-warning)_50%,var(--color-foreground))]"}>
                                {diff > 0 ? "+" : ""}{fmtNumber(diff)}
                              </span>
                            ) : null}
                          </td>
                        ) : null}
                        {planning && tr.status === "draft" ? <td className="tabular py-2 text-end">{v != null ? fmtMoney(v) : "—"}</td> : null}
                      </tr>
                    );
                  })}
                </tbody>
                {planning && tr.value != null ? (
                  <tfoot>
                    <tr className="border-t font-medium">
                      <td className="py-2" colSpan={tr.status === "draft" ? (askedCol ? 3 : 2) : 1}>
                        {tr.status === "requested" && tr.initiated_by !== "source"
                          ? t("inventory.transfers.valueAtYourCost", "Value at your cost")
                          : t("inventory.transfers.valueAtCost", "Value at cost")}
                      </td>
                      <td className="tabular py-2 text-end">{fmtMoney(tr.value)}</td>
                    </tr>
                  </tfoot>
                ) : null}
              </table>

              {limitKey && settings.transfer_approve_over != null ? (
                <p className="text-xs text-muted-foreground">
                  {limitKey === "over"
                    ? t("inventory.transfers.overApprovalLimit", { limit: fmtMoney(settings.transfer_approve_over), defaultValue: `At or over the ${fmtMoney(settings.transfer_approve_over)} approval limit. Only an approver can accept it.` })
                    : t("inventory.transfers.underApprovalLimit", { limit: fmtMoney(settings.transfer_approve_over), defaultValue: `Under the ${fmtMoney(settings.transfer_approve_over)} approval limit. No approver needed.` })}
                </p>
              ) : null}

              {tr.status === "received" && tr.value != null ? (
                <dl className="space-y-1 rounded-lg bg-muted p-3 text-sm">
                  <div className="flex justify-between"><dt>{t("inventory.transfers.sentAtCost", "Sent, at cost")}</dt><dd className="tabular">{fmtMoney(tr.value)}</dd></div>
                  <div className="flex justify-between"><dt>{t("inventory.transfers.receivedAtLoc", { location: tr.destination_branch_name, defaultValue: `Received at ${tr.destination_branch_name}` })}</dt><dd className="tabular">{fmtMoney(receivedValue)}</dd></div>
                  {backValue > 0 ? (
                    <div className="flex justify-between"><dt>{t("inventory.transfers.backAtLoc", { location: tr.source_branch_name, defaultValue: `Back on hand at ${tr.source_branch_name}` })}</dt><dd className="tabular">{fmtMoney(backValue)}</dd></div>
                  ) : null}
                </dl>
              ) : null}

              {tr.status === "received" && Math.abs(loss) > 0.5 ? (
                <p className="rounded-lg bg-muted p-3 text-sm">
                  {loss < 0
                    ? t("inventory.transfers.transitLoss", { value: fmtMoney(-loss), defaultValue: `Lost in transit: ${fmtMoney(-loss)}` })
                    : t("inventory.transfers.transitGain", { value: fmtMoney(loss), defaultValue: `More arrived than was sent: ${fmtMoney(loss)}` })}
                </p>
              ) : null}

              {tr.backorder_of_reference ? (
                <p className="text-xs text-muted-foreground">{t("inventory.transfers.resendOf", { ref: tr.backorder_of_reference, defaultValue: `Resend of ${tr.backorder_of_reference}` })}</p>
              ) : null}

              {tr.note ? (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{t("inventory.transfers.note", "Note")}</p>
                  <p className="whitespace-pre-line text-sm">{tr.note}</p>
                </div>
              ) : null}

              <TransferTimeline transfer={tr} settings={settings} />
            </div>
          </ScrollArea>

          {actions.length ? (
            <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t">
              {actions.includes("cancel") ? (
                <Button variant="ghost" onClick={() => setClosing("cancel")}>
                  <Ban className="size-4" />
                  {tr.status === "requested" ? t("inventory.transfers.withdraw", "Withdraw") : t("inventory.transfers.cancel", "Cancel transfer")}
                </Button>
              ) : null}
              {actions.includes("decline") ? (
                <Button variant="outline" onClick={() => setClosing("decline")}><X className="size-4" />{t("inventory.transfers.decline", "Decline")}</Button>
              ) : null}
              {actions.includes("edit") ? (
                <Button variant="outline" onClick={() => setDialog("edit")}><Pencil className="size-4" />{t("common.edit", "Edit")}</Button>
              ) : null}
              {actions.includes("accept") ? (
                <Button loading={accepting} onClick={() => (offer ? void acceptOffer() : setDialog("accept"))}>
                  <Check className="size-4" />
                  {offer ? t("inventory.transfers.acceptOfferTitle", "Accept offer") : t("inventory.transfers.accept", "Accept")}
                </Button>
              ) : null}
              {actions.includes("dispatch") ? (
                <Button onClick={() => setDispatching(true)}><Send className="size-4" />{t("inventory.transfers.sendNow", "Send now")}</Button>
              ) : null}
              {actions.includes("close") ? (
                <Button variant="outline" onClick={() => setClosingOut(true)}><XCircle className="size-4" />{t("inventory.transfers.closeTransfer", "Close transfer")}</Button>
              ) : null}
              {actions.includes("receive") ? (
                <Button onClick={() => setReceiving(true)}><PackageCheck className="size-4" />{t("inventory.transfers.receive", "Receive")}</Button>
              ) : null}
              {actions.includes("resolve") && openDiffs.length ? (
                <Button onClick={() => setSettling(openDiffs[0])}><Scale className="size-4" />{t("inventory.transfers.settle", "Settle…")}</Button>
              ) : null}
            </SheetFooter>
          ) : null}
        </SheetContent>
      </Sheet>

      <TransferDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        mode={dialog ?? "edit"}
        transfer={tr}
        branches={branches}
        myBranchIds={myBranchIds}
        onDone={onChanged}
      />
      <TransferReceiveDialog transfer={receiving ? tr : null} partialReceive={!!settings.transfer_partial_receive} onClose={() => setReceiving(false)} onDone={onChanged} />
      <TransferDispatchDialog transfer={dispatching ? tr : null} onClose={() => setDispatching(false)} onDone={onChanged} />
      <TransferCloseDialog transfer={closingOut ? tr : null} onClose={() => setClosingOut(false)} onDone={onChanged} />
      <TransferSettleDialog difference={settling} onClose={() => setSettling(null)} onDone={() => void invalidateInventory()} />
      <CloseDialog transfer={closing ? tr : null} kind={closing ?? "cancel"} onClose={() => setClosing(null)} onDone={onChanged} />
    </>
  );
}

/** Decline a request (reason required) or cancel/withdraw (reason optional). */
function CloseDialog({ transfer: tr, kind, onClose, onDone }: { transfer: StockTransfer | null; kind: "decline" | "cancel"; onClose: () => void; onDone: (t: StockTransfer) => void }) {
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setNote(""), [tr]);
  if (!tr) return null;
  const decline = kind === "decline";
  const inTransit = tr.status === "dispatched";

  const submit = async () => {
    setBusy(true);
    try {
      const body = { note: note.trim() || null };
      const next = decline ? await declineTransfer(tr.id, body) : await cancelStockTransfer(tr.id, body);
      await invalidateInventory();
      toast.success(decline ? t("inventory.transfers.declinedToast", "Request declined") : t("inventory.transfers.cancelledToast", "Transfer cancelled"));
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
          <DialogTitle>
            {decline ? t("inventory.transfers.declineTitle", { ref: tr.reference, defaultValue: `Decline ${tr.reference}?` })
              : t("inventory.transfers.cancelTitle", { ref: tr.reference, defaultValue: `Cancel ${tr.reference}?` })}
          </DialogTitle>
          <DialogDescription>
            {decline ? t("inventory.transfers.declineHint", { to: tr.destination_branch_name, defaultValue: `${tr.destination_branch_name} sees your reason.` })
              : inTransit ? t("inventory.transfers.cancelInTransitHint", { from: tr.source_branch_name, defaultValue: `The stock goes back on hand at ${tr.source_branch_name}.` })
              : t("inventory.transfers.cancelHint", "Nothing has moved yet.")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label>
            {t("inventory.transfers.reason", "Reason")}
            {decline ? null : <span className="text-muted-foreground"> ({t("common.optional", "optional")})</span>}
          </Label>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("common.back", "Back")}</Button>
          <Button variant="destructive" loading={busy} disabled={decline && !note.trim()} onClick={() => void submit()}>
            {decline ? t("inventory.transfers.decline", "Decline") : t("inventory.transfers.cancel", "Cancel transfer")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
