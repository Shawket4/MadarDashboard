import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/app/date-picker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { businessDate } from "@/lib/format";

/** Reverse a posted manual entry: the date the reversal is booked on, and why. Both go to the server. */
export function ReverseDialog({
  open, onOpenChange, entryRef, onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entryRef: string;
  onConfirm: (input: { date: string; reason: string }) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [date, setDate] = useState(businessDate());
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) { setDate(businessDate()); setReason(""); }
  }, [open]);
  const ok = reason.trim().length > 0 && !!date;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("accounting.journal.reverseTitle", "Reverse {{ref}}?", { ref: entryRef })}</DialogTitle>
          <DialogDescription>
            {t("accounting.journal.reverseBody", "A new entry with the debits and credits swapped is posted on the date you pick. This entry stays, marked Reversed.")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="reverse-date">{t("accounting.journal.reverseDate", "Reversal date")}</Label>
            <DatePicker id="reverse-date" dateOnly value={date} onChange={setDate} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reverse-reason">{t("accounting.journal.reason", "Reason")}</Label>
            <Textarea id="reverse-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button
            variant="destructive"
            loading={busy}
            disabled={!ok}
            onClick={async () => {
              setBusy(true);
              try { await onConfirm({ date, reason: reason.trim() }); onOpenChange(false); } catch { /* the caller has said why */ } finally { setBusy(false); }
            }}
          >
            {t("accounting.journal.reverse", "Reverse")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
