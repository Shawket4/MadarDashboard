import { useEffect, useState } from "react";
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
import { useAddCashMovement } from "./api";
import { getErrorMessage } from "@/data/api/errors";
import { useAttemptKeys } from "@/lib/attempt-key";
import { egpToPiastres } from "@/lib/format";
import { cn } from "@/lib/utils";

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
  // One client_ref per movement across retries: the server answers a client_ref
  // it has seen with that movement, so Save after an answer that never came is
  // the same pay-out, never a second one (sweep FDASH-W2-11).
  const keys = useAttemptKeys();

  useEffect(() => {
    if (open) {
      setDirection("in");
      setAmount("");
      setNote("");
      keys.reset();
    }
  }, [open, keys]);

  const { mutate, isPending } = useAddCashMovement();

  const num = Number(amount);
  const valid = amount !== "" && Number.isFinite(num) && num > 0 && note.trim() !== "";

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
          <div className="space-y-2">
            <Label htmlFor="cm-amount">{t("common.amount", "Amount")}</Label>
            <Input id="cm-amount" type="number" inputMode="decimal" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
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
              const act = { till: tillId, amount: egpToPiastres(num) * (direction === "out" ? -1 : 1), note: note.trim() };
              mutate(
                { tillId, data: { amount: act.amount, note: act.note, client_ref: keys.keyFor(act) } },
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
