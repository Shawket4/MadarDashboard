import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Combobox } from "@/components/app/combobox";
import { useAddCashMovement } from "./api";
import { getErrorMessage } from "@/data/api/errors";
import { useListCatalog } from "@/data/api/generated/api";
import { ArchiveFilter, PayoutType, type CashMovementRequest } from "@/data/api/generated/models";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { useHasFeature } from "@/hooks/use-plan";
import { useAttemptKeys } from "@/lib/attempt-key";
import { egpToPiastres } from "@/lib/format";
import { cn } from "@/lib/utils";
import { isPickable } from "@/features/inventory/archive";
import { PAYOUT_TYPES, payoutTypeLabel } from "./payout-types";

/** The item picker's "no item": a stock purchase may name none. */
const NO_ITEM = "__none__";

interface Props {
  tillId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CashMovementDialog({ tillId, open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  // What a pay-out was for: asked, never pre-selected (a default would turn
  // every hurried Save into "Expense" and the Pay-outs report would lie).
  const [payoutType, setPayoutType] = useState<PayoutType | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);
  // One client_ref per movement across retries: the server answers a client_ref
  // it has seen with that movement, so Save after an answer that never came is
  // the same pay-out, never a second one (sweep FDASH-W2-11).
  const keys = useAttemptKeys();

  useEffect(() => {
    if (open) {
      setDirection("in");
      setAmount("");
      setNote("");
      setPayoutType(null);
      setItemId(null);
      keys.reset();
    }
  }, [open, keys]);

  const { mutate, isPending } = useAddCashMovement();

  // A stock purchase may name the inventory item it bought (a label: nothing
  // is added to stock). Offered to people who can read the inventory, on a
  // plan that has it; everyone else records the type alone.
  const authz = useAuthz();
  const orgId = useOrgId();
  const hasInventory = useHasFeature("inventory");
  const out = direction === "out";
  const asksItem = out && payoutType === PayoutType.stock_purchase && hasInventory && authz.can(Cap.inventoryRead) && !!orgId;
  const catalog = useListCatalog(orgId ?? "", { status: ArchiveFilter.active }, { query: { enabled: open && asksItem } });
  const itemOptions = useMemo(
    () => [
      { value: NO_ITEM, label: t("tills.payoutItemNone", "Not named") },
      // `status=active` is only "not archived": an item switched off is not offered either, as in every picker.
      ...(catalog.data ?? []).filter(isPickable).map((c) => ({ value: c.id, label: c.name, keywords: c.category_name })),
    ],
    [catalog.data, t],
  );

  const num = Number(amount);
  const typeMissing = out && payoutType === null;
  const valid = amount !== "" && Number.isFinite(num) && num > 0 && note.trim() !== "" && !typeMissing;
  // Pay-in sends neither field; a pay-out its type, and the item only on a stock purchase.
  const label: Pick<CashMovementRequest, "payout_type" | "payout_item_id"> =
    out && payoutType
      ? { payout_type: payoutType, ...(asksItem && itemId ? { payout_item_id: itemId } : {}) }
      : {};

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("tills.cashMovement", "Cash movement")}</DialogTitle>
          <DialogDescription>{t("tills.cashMovementDesc", "Record cash paid into or taken out of the drawer.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div role="group" aria-label={t("tills.cashDialog.direction", "Direction")} className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={direction === "in" ? "default" : "outline"}
              aria-pressed={direction === "in"}
              className={cn(direction === "in" && "bg-success text-success-foreground hover:bg-success/90")}
              onClick={() => setDirection("in")}
            >
              <ArrowDownLeft className="size-4" aria-hidden="true" />
              {t("tills.cashIn", "Cash in")}
            </Button>
            <Button
              type="button"
              variant={direction === "out" ? "default" : "outline"}
              aria-pressed={direction === "out"}
              className={cn(direction === "out" && "bg-destructive text-destructive-foreground hover:bg-destructive/90")}
              onClick={() => setDirection("out")}
            >
              <ArrowUpRight className="size-4" aria-hidden="true" />
              {t("tills.cashOut", "Cash out")}
            </Button>
          </div>
          {/* The till's order: direction, amount, what it was for, the item, the note. */}
          <div className="space-y-2">
            <Label htmlFor="cm-amount">{t("common.amount", "Amount")}</Label>
            <Input id="cm-amount" type="number" inputMode="decimal" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          {out ? (
            <div className="space-y-2">
              <p id="cm-type-label" className="text-sm font-medium">
                {t("tills.payoutFor", "What was it for?")}
              </p>
              <div role="group" aria-labelledby="cm-type-label" aria-describedby={typeMissing ? "cm-type-hint" : undefined} className="flex flex-wrap gap-2">
                {PAYOUT_TYPES.map((type) => (
                  <Button
                    key={type}
                    type="button"
                    size="sm"
                    variant={payoutType === type ? "default" : "outline"}
                    aria-pressed={payoutType === type}
                    onClick={() => setPayoutType(type)}
                  >
                    {payoutTypeLabel(t, type)}
                  </Button>
                ))}
              </div>
              {typeMissing ? (
                <p id="cm-type-hint" className="text-xs text-muted-foreground">
                  {t("tills.payoutTypeRequired", "Pick what the pay-out was for.")}
                </p>
              ) : null}
            </div>
          ) : null}
          {asksItem ? (
            <div className="space-y-2">
              <Label htmlFor="cm-item">{t("tills.payoutItem", "What was bought")}</Label>
              <Combobox
                id="cm-item"
                options={itemOptions}
                value={itemId ?? NO_ITEM}
                onChange={(v) => setItemId(v === NO_ITEM ? null : v)}
              />
              <p className="text-xs text-muted-foreground">
                {t("tills.payoutItemHint", "Optional: an item from your inventory. Nothing is added to stock.")}
              </p>
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="cm-note">{t("common.notes", "Notes")}</Label>
            <Input id="cm-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("tills.cashNotePlaceholder", "Reason for this movement")} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            loading={isPending}
            disabled={!valid || !tillId}
            onClick={() => {
              if (!tillId) return;
              // The type and item are part of the act: another type after a
              // failed Save is another movement, with a new key.
              const act = { till: tillId, amount: egpToPiastres(num) * (out ? -1 : 1), note: note.trim(), ...label };
              mutate(
                { tillId, data: { amount: act.amount, note: act.note, ...label, client_ref: keys.keyFor(act) } },
                {
                  onSuccess: () => {
                    keys.settle(act);
                    toast.success(t("tills.cashRecorded", "Cash movement recorded"));
                    onOpenChange(false);
                  },
                  onError: (e) => toast.error(getErrorMessage(e)),
                },
              );
            }}
          >
            {t("common.save", "Save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
