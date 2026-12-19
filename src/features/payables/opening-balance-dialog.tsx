import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/app/date-picker";
import { NumberField } from "@/components/inputs/number-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { createSupplierDoc } from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { useOrgId } from "@/hooks/use-org-id";
import { businessDate, egpToPiastres } from "@/lib/format";
import { invalidatePayables } from "./lib";
import { BranchTagSelect, SupplierPicker, useDefaultBranchTag } from "./parts";

/** What we owed a supplier before Madar: one signed figure (negative = the supplier owes us). */
export function OpeningBalanceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const keys = useDialogAttemptKeys(open);
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [egp, setEgp] = useState<number | null>(null);
  const [date, setDate] = useState(businessDate());
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  // A branch manager tags their own branch (central is the owner's).
  const defaultBranch = useDefaultBranchTag();
  const [branchId, setBranchId] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- reset on open only; the default fills in below
  useEffect(() => { if (open) { setSupplierId(null); setEgp(null); setDate(businessDate()); setBranchId(defaultBranch); setRefusal(null); } }, [open]);
  // The branches arrive after the dialog opens: a branch-scoped caller (no
  // central) gets their default as soon as it is known.
  useEffect(() => {
    if (open && branchId === null && defaultBranch) setBranchId(defaultBranch);
  }, [open, branchId, defaultBranch]);


  const save = async () => {
    if (!supplierId || egp === null || egp === 0) return;
    setBusy(true);
    try {
      const act = { kind: "opening" as const, supplier_id: supplierId, branch_id: branchId, doc_date: date, lines: [], total: egpToPiastres(egp) };
      await createSupplierDoc(orgId, { ...act, client_ref: keys.keyFor(act) } as never);
      keys.settle(act);
      await invalidatePayables();
      toast.success(t("payables.toast.saved", "Saved."));
      onOpenChange(false);
    } catch (e) {
      const message = getErrorMessage(e);
      setRefusal(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("payables.action.openingBalance", "Opening balance")}</DialogTitle>
          <DialogDescription>{t("payables.field.openingHint", "A negative figure means the supplier owes you.")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label>{t("payables.col.supplier", "Supplier")}</Label><SupplierPicker value={supplierId} onChange={setSupplierId} /></div>
          <div className="space-y-1.5">
            <Label>{t("payables.field.openingAmount", "Opening balance (we owe)")}</Label>
            <NumberField value={egp} onChange={setEgp} min={-1e9} decimals={2} minDecimals={2} step={50} allowEmpty />
          </div>
          <div className="space-y-1.5"><Label>{t("payables.field.docDate", "Date")}</Label><DatePicker dateOnly value={date} onChange={setDate} triggerClassName="w-full" /></div>
          <div className="space-y-1.5"><Label>{t("payables.field.branch", "Branch tag")}</Label><BranchTagSelect value={branchId} onChange={setBranchId} /></div>
        </div>
        {refusal ? <p role="alert" className="text-sm text-destructive">{refusal}</p> : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!supplierId || !egp} onClick={() => void save()}>{t("payables.action.saveDraft", "Save draft")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
