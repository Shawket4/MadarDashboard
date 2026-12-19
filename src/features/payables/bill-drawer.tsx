/**
 * One supplier document (a bill, debit note or opening balance): header, the
 * three-way match, lines, instalments, what is set against it, and the next
 * step for this person. A posted bill is never edited: fix it with a debit note
 * or reverse it.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { StatusPill } from "@/components/app/status-pill";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  cancelSupplierDoc, holdSupplierDoc, postSupplierDoc, putDocAllocations, reverseSupplierDoc, useGetDocMatch, useGetSupplierDoc,
} from "@/data/api/generated/api";
import type { SupplierDocFull } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { businessDate, fmtDate, fmtMoney, fmtNumber } from "@/lib/format";
import { useConfirm } from "@/components/app/confirm-dialog";
import { daysBetween, invalidatePayables, postMode } from "./lib";
import { MatchPanel } from "./match-panel";
import { AllocationsDialog } from "./allocations-dialog";
import { DocStatusPill } from "./parts";
import { ReasonDialog } from "./reason-dialog";


export function BillDrawer({
  docId, onOpenChange, onEdit, onDebitNote,
}: {
  docId: string | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (doc: SupplierDocFull) => void;
  onDebitNote: (doc: SupplierDocFull) => void;
}) {
  const { t, i18n } = useTranslation();
  const side = i18n.dir() === "rtl" ? "left" : "right";
  const authz = useAuthz();
  const confirm = useConfirm();
  const canCreate = authz.can(Cap.purchasingBillsCreate);
  const canPost = authz.can(Cap.purchasingBillsPost);
  const q = useGetSupplierDoc(docId ?? "", { query: { enabled: !!docId } });
  const doc = q.data;
  const isBill = doc?.kind === "bill";
  const matchQ = useGetDocMatch(docId ?? "", { query: { enabled: !!docId && isBill } });
  const [busy, setBusy] = useState(false);
  const [reversing, setReversing] = useState(false);
  const [holding, setHolding] = useState(false);
  const [editingAlloc, setEditingAlloc] = useState(false);

  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await fn();
      await invalidatePayables();
      toast.success(done);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const mode = postMode(matchQ.data);
  const draft = doc?.status === "draft";
  const posted = doc?.status === "posted";

  return (
    <>
      <Sheet open={!!docId} onOpenChange={onOpenChange}>
        <SheetContent side={side} className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <bdi>{doc?.ref ?? ""}</bdi>
              {doc ? <DocStatusPill doc={doc} /> : null}
            </SheetTitle>
            <SheetDescription>
              {doc ? [doc.supplier_name, doc.supplier_number ? t("payables.statement.supplierInvoice", "invoice {{number}}", { number: doc.supplier_number }) : "", doc.purchase_orders.length ? t("payables.fromOrders", "from {{refs}}", { refs: doc.purchase_orders.map((p) => p.reference ?? "").join(", ") }) : ""].filter(Boolean).join(" · ") : ""}
            </SheetDescription>
          </SheetHeader>

          {q.isLoading || !doc ? (
            <div className="space-y-3 p-4"><Skeleton className="h-24" /><Skeleton className="h-40" /></div>
          ) : (
            <div className="space-y-5 px-4 pb-4">
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-muted-foreground">{t("payables.field.billDate", "Bill date")}</dt><dd>{fmtDate(doc.doc_date)}</dd></div>
                <div>
                  <dt className="text-muted-foreground">{t("payables.field.dueDate", "Due")}</dt>
                  <dd>
                    {doc.due_date ? fmtDate(doc.due_date) : "—"}
                    {doc.due_date ? <span className="text-muted-foreground"> {t("payables.daysCount", "({{count}} days)", { count: daysBetween(doc.doc_date, doc.due_date) })}</span> : null}
                  </dd>
                </div>
                <div><dt className="text-muted-foreground">{t("payables.col.deliveredTo", "Delivered to")}</dt><dd>{doc.delivered_to.length ? doc.delivered_to.join(", ") : (doc.branch_name ?? t("payables.central", "Central"))}</dd></div>
                {doc.reverses_ref ? <div><dt className="text-muted-foreground">{t("payables.statement.reversalOf", "reverses {{ref}}", { ref: doc.reverses_ref })}</dt><dd /></div> : null}
              </dl>

              {isBill && matchQ.data ? <MatchPanel match={matchQ.data} supplierName={doc.supplier_name} supplierNumber={doc.supplier_number} /> : null}

              <table className="w-full text-sm">
                <thead className="text-muted-foreground">
                  <tr>
                    <th className="text-start font-normal">{t("payables.field.item", "Item")}</th>
                    <th className="text-end font-normal">{t("payables.field.quantity", "Quantity")}</th>
                    <th className="text-end font-normal">{t("payables.field.lineTotal", "Line total")}</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {doc.lines.map((l) => (
                    <tr key={l.id} className="border-t">
                      <td>{l.item_name ?? l.description ?? l.expense_category ?? "—"}</td>
                      <td className="text-end">{fmtNumber(l.quantity)} {l.purchase_unit ?? ""}</td>
                      <td className="text-end">{fmtMoney(l.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="tabular-nums">
                  <tr className="border-t"><td colSpan={2} className="text-muted-foreground">{t("payables.field.subtotal", "Total before VAT")}</td><td className="text-end">{fmtMoney(doc.subtotal)}</td></tr>
                  <tr><td colSpan={2} className="text-muted-foreground">{t("payables.field.vat", "VAT")}</td><td className="text-end">{fmtMoney(doc.vat)}</td></tr>
                  <tr className="font-semibold"><td colSpan={2}>{t("payables.field.billTotal", "Bill total")}</td><td className="text-end">{fmtMoney(doc.total)}</td></tr>
                </tfoot>
              </table>

              {doc.installments.length > 0 ? (
                <section className="space-y-1">
                  {doc.installments.map((i) => (
                    <div key={i.id} className="flex justify-between text-sm">
                      <span>{fmtDate(i.due_date)}</span>
                      <span className="tabular-nums">{fmtMoney(i.residual)} / {fmtMoney(i.amount)}</span>
                    </div>
                  ))}
                </section>
              ) : null}

              {doc.allocations.length > 0 ? (
                <section className="space-y-1">
                  {doc.allocations.map((a) => (
                    <div key={a.id} className="flex justify-between text-sm">
                      <span><bdi>{a.from_ref}</bdi> → <bdi>{a.to_ref}</bdi>{a.released_on ? <StatusPill tone="neutral" className="ms-2">{t("payables.status.reversed", "Reversed")}</StatusPill> : null}</span>
                      <span className="tabular-nums">{fmtMoney(a.amount)}</span>
                    </div>
                  ))}
                </section>
              ) : null}

              {posted ? <p className="text-xs text-muted-foreground">{t("payables.postedFinal", "A posted bill is never edited. Fix it with a debit note, or reverse it.")}</p> : null}
            </div>
          )}

          {doc ? (
            <SheetFooter className="flex-row flex-wrap justify-end gap-2">
              {draft && canCreate ? (
                <>
                  <Button variant="outline" onClick={() => onEdit(doc)}>{t("payables.action.saveDraft", "Save draft")}</Button>
                  <Button variant="outline" disabled={busy} onClick={async () => { if (await confirm({ title: t("payables.confirm.cancelDraft", "Cancel this draft? It stays in the list as cancelled."), destructive: true, confirmLabel: t("payables.action.cancelDraft", "Cancel draft") })) void run(() => cancelSupplierDoc(doc.id), t("payables.toast.saved", "Saved.")); }}>{t("payables.action.cancelDraft", "Cancel draft")}</Button>
                </>
              ) : null}
              {posted && canPost && doc.kind !== "debit_note" ? (
                <Button variant="outline" disabled={busy} onClick={() => setHolding(true)}>
                  {doc.on_hold ? t("payables.action.releaseHold", "Take off hold") : t("payables.action.putOnHold", "Put on hold")}
                </Button>
              ) : null}
              {posted && canPost && (doc.kind === "debit_note" || (doc.kind === "opening" && doc.total < 0)) && doc.residual > 0 ? (
                <Button variant="outline" onClick={() => setEditingAlloc(true)}>{t("payables.action.editAllocations", "Change what it is set against")}</Button>
              ) : null}
              {posted && canPost ? <Button variant="outline" onClick={() => setReversing(true)}>{t("payables.action.reverse", "Reverse")}</Button> : null}
              {posted && canCreate && doc.kind === "bill" ? <Button variant="outline" onClick={() => onDebitNote(doc)}>{t("payables.action.addDebitNote", "Add debit note")}</Button> : null}
              {draft && canPost ? (
                <Button
                  loading={busy}
                  // Never post before the match says whether it needs an approver.
                  disabled={isBill && (mode === "blocked" || matchQ.isLoading)}
                  onClick={() => void run(() => postSupplierDoc(doc.id, mode === "approve" ? { approve: true } : {}), t("payables.toast.posted", "Posted."))}
                >
                  {mode === "approve" ? t("payables.action.approveAndPost", "Approve and post") : t("payables.action.post", "Post")}
                </Button>
              ) : null}
            </SheetFooter>
          ) : null}
        </SheetContent>
      </Sheet>

      {doc ? (
        <>
          <AllocationsDialog
            open={editingAlloc}
            onOpenChange={setEditingAlloc}
            title={doc.ref}
            supplierId={doc.supplier_id}
            capacity={Math.abs(doc.total)}
            current={doc.allocations}
            save={(allocations) => putDocAllocations(doc.id, { allocations })}
          />
          <ReasonDialog
            open={reversing}
            onOpenChange={setReversing}
            title={t("payables.confirm.reverseTitle", "Reverse {{ref}}?", { ref: doc.ref })}
            description={t("payables.confirm.reverseDoc", "A matching document is posted today and this one reads Reversed. Payments set against it go back on account.")}
            label={t("payables.field.reason", "Reason")}
            required
            destructive
            confirmLabel={t("payables.action.reverse", "Reverse")}
            onConfirm={async (reason) => {
              await run(() => reverseSupplierDoc(doc.id, { reason, date: businessDate() }), t("payables.toast.reversed", "Reversed."));
            }}
          />
          <ReasonDialog
            open={holding}
            onOpenChange={setHolding}
            title={doc.on_hold ? t("payables.action.releaseHold", "Take off hold") : t("payables.action.putOnHold", "Put on hold")}
            label={t("payables.field.note", "Note")}
            confirmLabel={doc.on_hold ? t("payables.action.releaseHold", "Take off hold") : t("payables.action.putOnHold", "Put on hold")}
            onConfirm={async (note) => {
              await run(() => holdSupplierDoc(doc.id, { on_hold: !doc.on_hold, note: note || null }), t("payables.toast.saved", "Saved."));
            }}
          />
        </>
      ) : null}
    </>
  );
}
