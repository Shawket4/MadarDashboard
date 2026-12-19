/**
 * "Change what it is set against": the same table as the payment dialog (Bill /
 * Due / Open / Set against / Open after), prefilled with what the payment or
 * credit is set against now. The server replaces the whole set; an empty list
 * puts it all on account.
 */
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { MoneyField } from "@/components/inputs/money-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useGetPayablesDue } from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { useOrgId } from "@/hooks/use-org-id";
import { fmtDate, fmtMoney } from "@/lib/format";
import { allocationsPayload, invalidatePayables, linesWithCurrent, prefillEdits, reallocationPreview, type CurrentAllocation } from "./lib";
import { openLinesOf } from "./open-lines";

export function AllocationsDialog({
  open, onOpenChange, title, supplierId, capacity, current, counted = true, save,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  supplierId: string;
  /** The payment amount, or the credit's size. */
  capacity: number;
  current: CurrentAllocation[];
  /** False for a DRAFT payment: the server does not count its plan in the open amounts. */
  counted?: boolean;
  save: (allocations: { installment_id: string; amount: number }[]) => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const due = useGetPayablesDue(orgId, { supplier_id: supplierId, until: "2099-12-31" } as never, { query: { enabled: open && !!orgId } });
  const lines = useMemo(() => linesWithCurrent(openLinesOf(due.data), current, counted), [due.data, current, counted]);
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setEdits(prefillEdits(current)); }, [open, current]);

  const preview = useMemo(() => reallocationPreview(lines, capacity, edits), [lines, capacity, edits]);

  const submit = async () => {
    setBusy(true);
    try {
      await save(allocationsPayload(preview.rows));
      await invalidatePayables();
      toast.success(t("payables.toast.saved", "Saved."));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("payables.action.editAllocations", "Change what it is set against")}</DialogTitle>
          <DialogDescription>{title} · {fmtMoney(capacity)}</DialogDescription>
        </DialogHeader>
        <table className="w-full text-sm" data-testid="alloc-table">
          <thead className="text-muted-foreground">
            <tr>
              <th className="text-start font-normal">{t("payables.col.bill", "Bill")}</th>
              <th className="text-start font-normal">{t("payables.col.due", "Due")}</th>
              <th className="text-end font-normal">{t("payables.col.open", "Open")}</th>
              <th className="text-end font-normal">{t("payables.col.setAgainst", "Set against")}</th>
              <th className="text-end font-normal">{t("payables.col.openAfter", "Open after")}</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {preview.rows.map((r) => (
              <tr key={r.installment_id} className="border-t">
                <td><bdi>{r.ref}</bdi></td>
                <td>{r.due_date ? fmtDate(r.due_date) : "—"}</td>
                <td className="text-end">{fmtMoney(r.residual)}</td>
                <td className="w-40 py-1">
                  <MoneyField value={r.amount} max={r.residual} onChange={(v) => setEdits((e) => ({ ...e, [r.installment_id]: v ?? 0 }))} aria-label={`${t("payables.col.setAgainst", "Set against")} ${r.ref}`} />
                </td>
                <td className="text-end">{fmtMoney(r.after)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-muted-foreground" data-testid="alloc-note">
          {preview.over
            ? t("payables.pay.overAmount", "The lines set against bills add up to more than the payment.")
            : preview.onAccount === 0
              ? t("payables.pay.nothingOnAccount", "Nothing is left on account.")
              : t("payables.pay.leftOnAccount", "{{amount}} stays on account.", { amount: fmtMoney(preview.onAccount) })}
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={preview.over || due.isLoading} onClick={() => void submit()}>{t("common.save", "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
