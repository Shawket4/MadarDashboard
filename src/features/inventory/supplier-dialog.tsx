import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Supplier } from "@/data/api/generated/models";
import { createSupplier, updateSupplier, useListPaymentTerms } from "@/data/api/generated/api";
import { useOrgModules } from "@/hooks/use-org-modules";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { getErrorMessage } from "@/data/api/errors";
import { invalidateInventory } from "./lib";
import { parseDays } from "./price-lines";

const NO_TERM = "none";

interface Props {
  orgId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier?: Supplier | null;
}

export function SupplierDialog({ orgId, open, onOpenChange, supplier }: Props) {
  const { t } = useTranslation();
  const editing = !!supplier;
  // One client_ref per new supplier across retries: a save whose answer never came
  // is that supplier, never a second one (sweep T4).
  const keys = useDialogAttemptKeys(open);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [active, setActive] = useState(true);
  // The accounts-payable fields: only with the org's payables module on.
  const payables = (useOrgModules() ?? []).includes("payables");
  const [code, setCode] = useState("");
  const [taxId, setTaxId] = useState("");
  const [address, setAddress] = useState("");
  const [leadDays, setLeadDays] = useState("");
  const [termId, setTermId] = useState(NO_TERM);
  const [bank, setBank] = useState("");
  const [notes, setNotes] = useState("");
  const terms = useListPaymentTerms(orgId, { query: { enabled: open && payables && !!orgId } });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(supplier?.name ?? "");
    setContact(supplier?.contact_name ?? "");
    setEmail(supplier?.email ?? "");
    setPhone(supplier?.phone ?? "");
    setActive(supplier?.is_active ?? true);
    setCode(supplier?.code ?? "");
    setTaxId(supplier?.tax_id ?? "");
    setAddress(supplier?.address ?? "");
    setLeadDays(supplier?.lead_days == null ? "" : String(supplier.lead_days));
    setTermId(supplier?.payment_term_id ?? NO_TERM);
    setBank(supplier?.bank_details ?? "");
    setNotes(supplier?.notes ?? "");
  }, [open, supplier]);

  const leadN = leadDays.trim() === "" ? null : parseDays(leadDays);
  const leadBad = leadDays.trim() !== "" && leadN == null;

  /** The payables fields as they would be sent (null clears). */
  const extra = () => ({
    code: code.trim() || null,
    tax_id: taxId.trim() || null,
    address: address.trim() || null,
    lead_days: leadN,
    payment_term_id: termId === NO_TERM ? null : termId,
    bank_details: bank.trim() || null,
    notes: notes.trim() || null,
  });

  const submit = async () => {
    if (!name.trim() || (payables && leadBad)) return;
    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        contact_name: contact.trim() || null,
        email: email.trim() || null,
        phone: phone.trim() || null,
      };
      if (editing && supplier) {
        const patch: Record<string, unknown> = {};
        if (payables) {
          // Only what changed; null clears.
          const now = extra();
          const was: Record<keyof typeof now, unknown> = {
            code: supplier.code ?? null,
            tax_id: supplier.tax_id ?? null,
            address: supplier.address ?? null,
            lead_days: supplier.lead_days ?? null,
            payment_term_id: supplier.payment_term_id ?? null,
            bank_details: supplier.bank_details ?? null,
            notes: supplier.notes ?? null,
          };
          for (const k of Object.keys(now) as (keyof typeof now)[]) if (now[k] !== was[k]) patch[k] = now[k];
        }
        await updateSupplier(supplier.id, { ...payload, is_active: active, ...patch });
      } else {
        const full = payables ? { ...payload, ...extra() } : payload;
        await createSupplier(orgId, { ...full, client_ref: keys.keyFor({ orgId, ...full }) });
        keys.settle({ orgId, ...full });
      }
      await invalidateInventory();
      toast.success(t("common.savedChanges", "Changes saved"));
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? t("inventory.purchasing.editSupplier", "Edit supplier") : t("inventory.purchasing.newSupplier", "New supplier")}</DialogTitle>
          <DialogDescription>{t("inventory.purchasing.suppliers", "Suppliers")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("inventory.purchasing.supplier", "Supplier")}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label>{t("inventory.purchasing.contactName", "Contact name")}</Label>
            <Input value={contact} onChange={(e) => setContact(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.email", "Email")}</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("inventory.purchasing.phone", "Phone")}</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          {payables ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="supplier-code">{t("inventory.purchasing.supplierCode", "Supplier code")}</Label>
                  <Input id="supplier-code" value={code} onChange={(e) => setCode(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="supplier-tax">{t("inventory.purchasing.taxId", "Tax registration number")}</Label>
                  <Input id="supplier-tax" value={taxId} onChange={(e) => setTaxId(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="supplier-address">{t("inventory.purchasing.address", "Address")}</Label>
                <Input id="supplier-address" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="supplier-lead">{t("inventory.purchasing.leadDays", "Lead time (days)")}</Label>
                  <Input
                    id="supplier-lead" type="number" min="0" max="365" step="1"
                    aria-invalid={leadBad || undefined}
                    value={leadDays} onChange={(e) => setLeadDays(e.target.value)} className="tabular"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("inventory.purchasing.paymentTerms", "Payment terms")}</Label>
                  <Select value={termId} onValueChange={setTermId}>
                    <SelectTrigger className="w-full" aria-label={t("inventory.purchasing.paymentTerms", "Payment terms")}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_TERM}>{t("inventory.purchasing.noPaymentTerms", "None")}</SelectItem>
                      {(terms.data ?? [])
                        .filter((p) => p.is_active || p.id === supplier?.payment_term_id)
                        .map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="supplier-bank">{t("inventory.purchasing.bankDetails", "Bank details")}</Label>
                <Textarea id="supplier-bank" rows={2} value={bank} onChange={(e) => setBank(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="supplier-notes">{t("inventory.purchasing.notes", "Notes")}</Label>
                <Textarea id="supplier-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </>
          ) : null}
          {editing ? (
            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label>{t("inventory.purchasing.supplierActive", "Active")}</Label>
              <Switch checked={active} onCheckedChange={setActive} />
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!name.trim() || (payables && leadBad)} onClick={() => void submit()}>{t("common.save", "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
