/**
 * Create or edit a draft: a bill or a debit note (same form). Supplier, the
 * supplier's invoice number, date, branch tag or central, payment term, then
 * lines (an item, or a category with a description), quantity, unit, line total
 * and VAT in piastres. A debit note also says which bill it is against.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";

import { Combobox } from "@/components/app/combobox";
import { DatePicker } from "@/components/app/date-picker";
import { SummaryLine } from "@/components/app/list-row";
import { MoneyField } from "@/components/inputs/money-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import {
  createSupplierDoc, updateSupplierDoc, useListCatalog, useListPaymentTerms, useListSupplierDocs,
} from "@/data/api/generated/api";
import type { DocLineInput, SupplierDocFull } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { useOrgId } from "@/hooks/use-org-id";
import { businessDate, fmtMoney } from "@/lib/format";
import { invalidatePayables } from "./lib";
import { BranchTagSelect, SupplierPicker, useDefaultBranchTag } from "./parts";

type LineKind = "item" | "freight" | "service" | "other";

interface Line {
  key: number;
  kind: LineKind;
  itemId: string | null;
  description: string;
  qty: string;
  unit: string;
  subtotal: number | null;
  vat: number | null;
}

const blank = (key: number): Line => ({ key, kind: "item", itemId: null, description: "", qty: "1", unit: "", subtotal: null, vat: null });

/** What the lines add up to: before VAT, VAT, total. Pure so it can be tested. */
export const lineTotals = (lines: Pick<Line, "subtotal" | "vat">[]) => {
  const subtotal = lines.reduce((s, l) => s + (l.subtotal ?? 0), 0);
  const vat = lines.reduce((s, l) => s + (l.vat ?? 0), 0);
  return { subtotal, vat, total: subtotal + vat };
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: "bill" | "debit_note";
  /** A draft being edited. */
  doc?: SupplierDocFull | null;
  /** A debit note started from this bill. */
  appliesTo?: { id: string; supplier_id: string; branch_id?: string | null } | null;
  onSaved?: (doc: SupplierDocFull) => void;
}

export function BillDialog({ open, onOpenChange, kind, doc, appliesTo, onSaved }: Props) {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const keys = useDialogAttemptKeys(open);
  const seq = useRef(0);
  const next = () => ++seq.current;

  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [number, setNumber] = useState("");
  const [date, setDate] = useState(businessDate());
  const [branchId, setBranchId] = useState<string | null>(null);
  const [termId, setTermId] = useState<string>("none");
  const [applies, setApplies] = useState<string>("none");
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  // A branch manager tags their own branch (central is the owner's).
  const defaultBranch = useDefaultBranchTag();

  const catalog = useListCatalog(orgId, undefined, { query: { enabled: open && !!orgId } });
  const terms = useListPaymentTerms(orgId, { query: { enabled: open && !!orgId } });
  const itemOptions = useMemo(() => (catalog.data ?? []).map((c) => ({ value: c.id, label: c.name })), [catalog.data]);
  const itemUnit = (id: string | null) => (catalog.data ?? []).find((c) => c.id === id)?.unit ?? "";

  const bills = useListSupplierDocs(orgId, { kind: "bill", status: "posted", supplier_id: supplierId ?? undefined, limit: 200 } as never, {
    query: { enabled: open && kind === "debit_note" && !!supplierId },
  });

  useEffect(() => {
    if (!open) return;
    setSupplierId(doc?.supplier_id ?? appliesTo?.supplier_id ?? null);
    setNumber(doc?.supplier_number ?? "");
    setDate(doc?.doc_date ?? businessDate());
    // A debit note for a bill follows that bill's branch.
    setBranchId(doc ? (doc.branch_id ?? null) : (appliesTo?.branch_id ?? defaultBranch));
    setRefusal(null);
    setTermId(doc?.payment_term_id ?? "none");
    setApplies(doc?.applies_to_doc_id ?? appliesTo?.id ?? "none");
    setLines(
      doc && doc.lines.length
        ? doc.lines.map((l) => ({
            key: next(),
            kind: l.org_ingredient_id ? "item" : ((l.expense_category as LineKind | null) ?? "other"),
            itemId: l.org_ingredient_id ?? null,
            description: l.description ?? "",
            qty: String(l.quantity),
            unit: l.purchase_unit ?? "",
            subtotal: l.line_subtotal,
            vat: l.vat,
          }))
        : [blank(next())],
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // The branches arrive after the dialog opens: a branch-scoped caller (no
  // central) gets their default as soon as it is known.
  useEffect(() => {
    if (open && !doc && branchId === null && defaultBranch) setBranchId(defaultBranch);
  }, [open, doc, branchId, defaultBranch]);

  const setLine = (key: number, patch: Partial<Line>) => setLines((p) => p.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const totals = lineTotals(lines);
  const started = (l: Line) => l.subtotal !== null || !!l.itemId || l.description.trim() !== "";
  const lineOk = (l: Line) => l.subtotal !== null && l.subtotal >= 0 && (l.kind === "item" ? !!l.itemId : l.description.trim() !== "") && Number(l.qty) > 0;
  const startedLines = lines.filter(started);
  const canSave = !!supplierId && startedLines.length > 0 && startedLines.every(lineOk);

  const save = async () => {
    if (!canSave || !supplierId) return;
    setBusy(true);
    try {
      const payloadLines: DocLineInput[] = startedLines.map((l) => ({
        ...(l.kind === "item" ? { org_ingredient_id: l.itemId } : { expense_category: l.kind, description: l.description.trim() }),
        quantity: Number(l.qty),
        purchase_unit: l.unit || (l.kind === "item" ? itemUnit(l.itemId) || null : null),
        line_subtotal: l.subtotal ?? 0,
        vat: l.vat ?? 0,
      }));
      const body = {
        supplier_id: supplierId,
        branch_id: branchId,
        supplier_number: number.trim() || null,
        doc_date: date || null,
        payment_term_id: termId === "none" ? null : termId,
        ...(kind === "debit_note" ? { applies_to_doc_id: applies === "none" ? null : applies } : {}),
        lines: payloadLines,
      };
      let saved: SupplierDocFull;
      if (doc) saved = await updateSupplierDoc(doc.id, body as never);
      else {
        const act = { kind, ...body };
        saved = await createSupplierDoc(orgId, { ...act, client_ref: keys.keyFor(act) } as never);
        keys.settle(act);
      }
      await invalidatePayables();
      toast.success(t("payables.toast.saved", "Saved."));
      onSaved?.(saved);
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

  const title = kind === "bill" ? t("payables.action.createBill", "Create bill") : t("payables.action.newDebitNote", "New debit note");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{doc?.ref ?? t("payables.status.draft", "Draft")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("payables.col.supplier", "Supplier")}</Label>
              <SupplierPicker value={supplierId} onChange={setSupplierId} disabled={!!doc} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bill-number">{t("payables.field.supplierNumber", "Supplier's invoice number")}</Label>
              <Input id="bill-number" value={number} onChange={(e) => setNumber(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{kind === "bill" ? t("payables.field.billDate", "Bill date") : t("payables.field.docDate", "Date")}</Label>
              <DatePicker dateOnly value={date} onChange={setDate} triggerClassName="w-full" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("payables.field.branch", "Branch tag")}</Label>
              <BranchTagSelect value={branchId} onChange={setBranchId} />
            </div>
            {kind === "bill" ? (
              <div className="space-y-1.5">
                <Label>{t("payables.field.paymentTerm", "Payment terms")}</Label>
                <Select value={termId} onValueChange={setTermId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t("payables.field.noTerm", "Due in one payment")}</SelectItem>
                    {(terms.data ?? []).filter((x) => x.is_active || x.id === termId).map((x) => <SelectItem key={x.id} value={x.id}>{x.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>{t("payables.field.appliesTo", "Against bill")}</Label>
                <Select value={applies} onValueChange={setApplies} disabled={!supplierId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t("payables.pay.onAccountOnly", "On account")}</SelectItem>
                    {(bills.data?.items ?? []).map((b) => <SelectItem key={b.id} value={b.id}>{b.ref} · {fmtMoney(b.residual)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-2">
            {lines.map((l) => (
              <div key={l.key} className="space-y-2 rounded-lg border p-2" data-testid="doc-line">
                <div className="flex items-center gap-2">
                  <Select value={l.kind} onValueChange={(v) => setLine(l.key, { kind: v as LineKind })}>
                    <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="item">{t("payables.field.item", "Item")}</SelectItem>
                      <SelectItem value="freight">{t("payables.category.freight", "Freight")}</SelectItem>
                      <SelectItem value="service">{t("payables.category.service", "Service")}</SelectItem>
                      <SelectItem value="other">{t("payables.category.other", "Other")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex-1">
                    {l.kind === "item" ? (
                      <Combobox options={itemOptions} value={l.itemId} onChange={(id) => setLine(l.key, { itemId: id, unit: itemUnit(id) })} placeholder={t("payables.field.item", "Item")} />
                    ) : (
                      <Input value={l.description} onChange={(e) => setLine(l.key, { description: e.target.value })} placeholder={t("payables.field.description", "Description")} />
                    )}
                  </div>
                  <Button variant="ghost" size="icon-sm" aria-label={t("payables.action.removeLine", "Remove line")} onClick={() => setLines((p) => (p.length > 1 ? p.filter((x) => x.key !== l.key) : p))}>
                    <X className="size-4" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="space-y-1">
                    <Label className="text-xs">{t("payables.field.quantity", "Quantity")}</Label>
                    <Input type="number" min="0" step="0.001" className="tabular" value={l.qty} onChange={(e) => setLine(l.key, { qty: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t("payables.field.unit", "Unit")}</Label>
                    <Input value={l.unit} onChange={(e) => setLine(l.key, { unit: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t("payables.field.lineTotal", "Line total")}</Label>
                    <MoneyField value={l.subtotal} onChange={(v) => setLine(l.key, { subtotal: v })} allowEmpty />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t("payables.field.vat", "VAT")}</Label>
                    <MoneyField value={l.vat} onChange={(v) => setLine(l.key, { vat: v })} allowEmpty />
                  </div>
                </div>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setLines((p) => [...p, blank(next())])}>
              <Plus className="size-4" /> {t("payables.action.addLine", "Add line")}
            </Button>
          </div>

          <div className="border-t pt-2">
            <SummaryLine label={t("payables.field.subtotal", "Total before VAT")} value={fmtMoney(totals.subtotal)} />
            <SummaryLine label={t("payables.field.vat", "VAT")} value={fmtMoney(totals.vat)} />
            <SummaryLine emphasis label={kind === "bill" ? t("payables.field.billTotal", "Bill total") : t("payables.field.docTotal", "Total")} value={fmtMoney(totals.total)} />
          </div>
        </div>

        {refusal ? <p role="alert" className="text-sm text-destructive" data-testid="doc-refusal">{refusal}</p> : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} disabled={!canSave} onClick={() => void save()}>{t("payables.action.saveDraft", "Save draft")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
