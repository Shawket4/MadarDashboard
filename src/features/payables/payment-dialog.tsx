/**
 * A supplier payment: method, amount, then the supplier's open bills with what
 * the payment is set against (oldest due first by default, editable) and what
 * each has open after. Cash from a till posts at once; a branch manager who may
 * not post other methods records a draft the owner posts.
 */
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { DatePicker } from "@/components/app/date-picker";
import { MoneyField } from "@/components/inputs/money-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { createSupplierPayment, useGetPayablesDue, useListOpenTills } from "@/data/api/generated/api";
import type { PaymentMethod } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { useOrgId } from "@/hooks/use-org-id";
import { businessDate, fmtDate, fmtMoney } from "@/lib/format";
import { allocationsPayload, autoAllocate, invalidatePayables, withEdits } from "./lib";
import { openLinesOf } from "./open-lines";
import { BranchTagSelect, SupplierPicker, useCentralAllowed, useDefaultBranchTag } from "./parts";

export const METHODS: PaymentMethod[] = ["till_cash", "safe_cash", "bank_transfer", "instapay", "cheque", "wallet"];
const METHOD_FALLBACK: Record<PaymentMethod, string> = {
  till_cash: "Cash from a till", safe_cash: "Cash from the safe", bank_transfer: "Bank transfer", instapay: "InstaPay", cheque: "Cheque", wallet: "Wallet",
};

export function PaymentDialog({ open, onOpenChange, supplierId: initialSupplier }: { open: boolean; onOpenChange: (o: boolean) => void; supplierId?: string | null }) {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const authz = useAuthz();
  const canPost = authz.can(Cap.purchasingPaymentsPost);
  const keys = useDialogAttemptKeys(open);

  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("bank_transfer");
  const [amount, setAmount] = useState<number | null>(null);
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [branchId, setBranchId] = useState<string | null>(null);
  const [tillId, setTillId] = useState<string>("");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(businessDate());
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  // A branch manager tags their own branch (central is the owner's).
  const defaultBranch = useDefaultBranchTag();
  // A branch-scoped caller cannot list central bills; posting still sets the
  // money against them (oldest due first over every open bill).
  const central = useCentralAllowed();

  useEffect(() => {
    if (!open) return;
    setSupplierId(initialSupplier ?? null); setMethod("bank_transfer"); setAmount(null); setEdits({});
    setBranchId(defaultBranch); setTillId(""); setReference(""); setPaidOn(businessDate()); setRefusal(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset on open only; the default fills in below
  }, [open, initialSupplier]);
  // The branches arrive after the dialog opens: a branch-scoped caller (no
  // central) gets their default as soon as it is known.
  useEffect(() => {
    if (open && branchId === null && defaultBranch) setBranchId(defaultBranch);
  }, [open, branchId, defaultBranch]);

  useEffect(() => setEdits({}), [supplierId, amount]);

  const due = useGetPayablesDue(orgId, { supplier_id: supplierId ?? undefined, until: "2099-12-31" } as never, { query: { enabled: open && !!orgId && !!supplierId } });
  const lines = useMemo(() => openLinesOf(due.data), [due.data]);
  const amt = amount ?? 0;
  const preview = useMemo(() => withEdits(autoAllocate(lines, amt), amt, edits), [lines, amt, edits]);

  const tills = useListOpenTills(branchId ?? "", { query: { enabled: open && method === "till_cash" && !!branchId } });

  const isTill = method === "till_cash";
  const posts = isTill || canPost;
  const ready = !!supplierId && amt > 0 && !preview.over && (!isTill || !!tillId);

  const submit = async () => {
    if (!ready || !supplierId) return;
    setBusy(true);
    setRefusal(null);
    try {
      const act = {
        supplier_id: supplierId, method, amount: amt, branch_id: branchId, till_id: isTill ? tillId : null,
        paid_on: paidOn, reference: reference.trim() || null, post: posts,
        // Untouched preview = the intent "oldest due first": the server applies it
        // when the payment posts, over every open bill of the supplier (including
        // central ones a branch manager cannot list). Edited = this exact list.
        ...(Object.keys(edits).length === 0
          ? { auto_allocate: true }
          : { auto_allocate: false, allocations: allocationsPayload(preview.rows) }),
      };
      await createSupplierPayment(orgId, { ...act, client_ref: keys.keyFor(act) } as never);
      keys.settle(act);
      await invalidatePayables();
      toast.success(posts ? t("payables.toast.posted", "Posted.") : t("payables.toast.saved", "Saved."));
      onOpenChange(false);
    } catch (e) {
      // Said in the dialog too, which stays open to fix it (walk 2026-12-19).
      const message = getErrorMessage(e);
      setRefusal(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("payables.action.newPayment", "New payment")}</DialogTitle>
          <DialogDescription>{t("payables.pay.autoHint", "Set against the oldest due bill first. You can change it.")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>{t("payables.col.supplier", "Supplier")}</Label><SupplierPicker value={supplierId} onChange={setSupplierId} /></div>
            <div className="space-y-1.5">
              <Label>{t("payables.field.method", "Method")}</Label>
              <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
                <SelectTrigger aria-label={t("payables.field.method", "Method")}><SelectValue /></SelectTrigger>
                <SelectContent>{METHODS.map((m) => <SelectItem key={m} value={m}>{t(`payables.method.${m}`, METHOD_FALLBACK[m])}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{t("payables.field.amount", "Amount")}</Label><MoneyField value={amount} onChange={setAmount} allowEmpty aria-label={t("payables.field.amount", "Amount")} /></div>
            <div className="space-y-1.5"><Label>{t("payables.field.paidOn", "Paid on")}</Label><DatePicker dateOnly value={paidOn} onChange={setPaidOn} triggerClassName="w-full" /></div>
            <div className="space-y-1.5"><Label>{t("payables.field.branch", "Branch tag")}</Label><BranchTagSelect value={branchId} onChange={(b) => { setBranchId(b); setTillId(""); }} /></div>
            {isTill ? (
              <>
                <div className="space-y-1.5">
                  <Label>{t("payables.field.till", "Till")}</Label>
                  <Select value={tillId} onValueChange={setTillId} disabled={!branchId}>
                    <SelectTrigger aria-label={t("payables.field.till", "Till")}><SelectValue /></SelectTrigger>
                    <SelectContent>{(tills.data ?? []).map((tl) => <SelectItem key={tl.id} value={tl.id}>{t("payables.method.tillOf", "Cash from {{name}}'s till", { name: tl.teller_name })}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </>
            ) : (
              <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="pay-ref">{t("payables.field.reference", "Reference (bank or cheque)")}</Label><Input id="pay-ref" value={reference} onChange={(e) => setReference(e.target.value)} /></div>
            )}
          </div>

          {supplierId ? (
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
                    <td>{fmtDate(r.due_date)}</td>
                    <td className="text-end">{fmtMoney(r.residual)}</td>
                    <td className="w-40 py-1">
                      <MoneyField value={r.amount} max={r.residual} onChange={(v) => setEdits((e) => ({ ...e, [r.installment_id]: v ?? 0 }))} aria-label={t("payables.col.setAgainst", "Set against") + " " + r.ref} />
                    </td>
                    <td className="text-end">{fmtMoney(r.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}

          {supplierId && amt > 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="alloc-note">
              {preview.over
                ? t("payables.pay.overAmount", "The lines set against bills add up to more than the payment.")
                : preview.onAccount === 0
                  ? t("payables.pay.nothingOnAccount", "Nothing is left on account.")
                  : t("payables.pay.leftOnAccount", "{{amount}} stays on account.", { amount: fmtMoney(preview.onAccount) })}
              {" "}{t("payables.pay.derivedStatus", "The bill's status is worked out from what is set against it.")}
            </p>
          ) : null}
          {supplierId && !central && Object.keys(edits).length === 0 ? (
            <p className="text-xs text-muted-foreground" data-testid="pay-hidden-central">
              {t("payables.pay.hiddenCentral", "Bills you can't see here (central ones) count too: when the payment is posted it is set against the oldest due bills of all.")}
            </p>
          ) : null}
          {isTill ? <p className="text-xs text-muted-foreground">{t("payables.pay.tillPostsNow", "Cash from a till posts at once and writes a pay-out on that till. The till must be open.")}</p> : null}
          {!isTill && !canPost ? <p className="text-xs text-muted-foreground">{t("payables.pay.recordOnly", "You can record this payment. The owner or an admin posts it.")}</p> : null}
          {refusal ? <p role="alert" className="text-sm text-destructive" data-testid="pay-refusal">{refusal}</p> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!ready} onClick={() => void submit()}>
            {posts ? t("payables.action.postPayment", "Post payment") : t("payables.action.recordPayment", "Record payment")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
