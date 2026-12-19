/**
 * One journal entry: its header, the lines (account, branch, supplier, label,
 * debit, credit) with the totals, and the links to what it reverses / what
 * reversed it. A manual draft is edited, posted or deleted; a posted manual or
 * opening entry is reversed; an entry the poster wrote from a document has no
 * action ("From a document"): the document is corrected instead.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useConfirm } from "@/components/app/confirm-dialog";
import { StatusPill } from "@/components/app/status-pill";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { deleteJournalEntry, postJournalEntry, reverseJournalEntry, useGetJournalEntry } from "@/data/api/generated/api";
import type { JournalEntry } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { fmtDate, fmtMoney } from "@/lib/format";
import { invalidateAccounting, isEditableDraft, isFromDocument, isReversible, movedPastLock } from "../lib";
import { EntryKindPill, EntryStatusPill, sourceText } from "../parts";
import { ReverseDialog } from "./reverse-dialog";

export function EntryDrawer({
  entryId, onOpenChange, onOpenEntry, onEdit,
}: {
  entryId: string | null;
  onOpenChange: (open: boolean) => void;
  /** Open another entry (the one this reverses, or reversed it). */
  onOpenEntry: (id: string) => void;
  /** Edit a manual draft in the manual entry dialog. */
  onEdit?: (entry: JournalEntry) => void;
}) {
  const { t, i18n } = useTranslation();
  const side = i18n.dir() === "rtl" ? "left" : "right";
  const authz = useAuthz();
  const confirm = useConfirm();
  const canCreate = authz.can(Cap.accountingEntriesCreate);
  const canPost = authz.can(Cap.accountingEntriesPost);
  const q = useGetJournalEntry(entryId ?? "", { query: { enabled: !!entryId } });
  const e = q.data;
  const [busy, setBusy] = useState(false);
  const [reversing, setReversing] = useState(false);

  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await fn();
      await invalidateAccounting();
      toast.success(done);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const lines = e?.lines ?? [];
  const showBranch = lines.some((l) => l.branch_name);
  const showSupplier = lines.some((l) => l.supplier_name);
  const draft = !!e && isEditableDraft(e);

  return (
    <>
      <Sheet open={!!entryId} onOpenChange={onOpenChange}>
        <SheetContent side={side} className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle className="flex flex-wrap items-center gap-2">
              <bdi>{e?.ref ?? t("accounting.journal.draftRef", "Draft")}</bdi>
              {e ? <EntryStatusPill status={e.status} /> : null}
              {e ? <EntryKindPill kind={e.kind} /> : null}
            </SheetTitle>
            <SheetDescription>{e ? [fmtDate(e.date), sourceText(e, t as never), e.branch_name ?? ""].filter(Boolean).join(" · ") : ""}</SheetDescription>
          </SheetHeader>

          {q.isLoading || !e ? (
            <div className="space-y-3 p-4"><Skeleton className="h-16" /><Skeleton className="h-40" /></div>
          ) : (
            <div className="space-y-5 px-4 pb-4">
              {e.memo ? <p className="text-sm">{e.memo}</p> : null}
              {movedPastLock(e) ? (
                <p className="text-sm text-muted-foreground" data-testid="moved-past-lock">
                  <StatusPill tone="warning" className="me-2">{t("accounting.journal.movedPastLock", "Moved past the lock date")}</StatusPill>
                  {t("accounting.journal.movedPastLockBody", "It happened on {{date}}, which is locked, so it is booked on {{booked}}.", { date: fmtDate(e.event_date), booked: fmtDate(e.date) })}
                </p>
              ) : null}

              <dl className="grid grid-cols-2 gap-3 text-sm">
                {e.reverses_id ? (
                  <div>
                    <dt className="text-muted-foreground">{t("accounting.journal.reverses", "Reverses")}</dt>
                    <dd><Button variant="link" className="h-auto p-0" onClick={() => onOpenEntry(e.reverses_id as string)}><bdi>{e.reverses_ref ?? e.reverses_id}</bdi></Button></dd>
                  </div>
                ) : null}
                {e.reversed_by_id ? (
                  <div>
                    <dt className="text-muted-foreground">{t("accounting.journal.reversedBy", "Reversed by")}</dt>
                    <dd><Button variant="link" className="h-auto p-0" onClick={() => onOpenEntry(e.reversed_by_id as string)}><bdi>{e.reversed_by_ref ?? e.reversed_by_id}</bdi></Button></dd>
                  </div>
                ) : null}
                {e.created_by_name ? <div><dt className="text-muted-foreground">{t("accounting.journal.createdBy", "Written by")}</dt><dd>{e.created_by_name}</dd></div> : null}
                {e.posted_by_name ? <div><dt className="text-muted-foreground">{t("accounting.journal.postedBy", "Posted by")}</dt><dd>{e.posted_by_name}</dd></div> : null}
              </dl>

              <div className="overflow-x-auto rounded-2xl border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-muted-foreground">
                    <tr>
                      <th className="p-2 text-start font-normal">{t("accounting.common.account", "Account")}</th>
                      {showBranch ? <th className="p-2 text-start font-normal">{t("accounting.common.branch", "Branch")}</th> : null}
                      {showSupplier ? <th className="p-2 text-start font-normal">{t("accounting.common.supplier", "Supplier")}</th> : null}
                      <th className="p-2 text-start font-normal">{t("accounting.journal.col.label", "Label")}</th>
                      <th className="p-2 text-end font-normal">{t("accounting.common.debit", "Debit")}</th>
                      <th className="p-2 text-end font-normal">{t("accounting.common.credit", "Credit")}</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {lines.map((l) => (
                      <tr key={l.id} className="border-t" data-testid="entry-line">
                        <td className="p-2"><bdi className="text-muted-foreground">{l.account_code}</bdi> {l.account_name}</td>
                        {showBranch ? <td className="p-2">{l.branch_name ?? ""}</td> : null}
                        {showSupplier ? <td className="p-2">{l.supplier_name ?? ""}</td> : null}
                        <td className="p-2">{l.label ?? ""}</td>
                        <td className="p-2 text-end">{l.debit ? fmtMoney(l.debit) : ""}</td>
                        <td className="p-2 text-end">{l.credit ? fmtMoney(l.credit) : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="tabular-nums font-semibold">
                    <tr className="border-t-2" data-testid="entry-totals">
                      <td className="p-2" colSpan={1 + (showBranch ? 1 : 0) + (showSupplier ? 1 : 0) + 1}>{t("accounting.common.total", "Total")}</td>
                      <td className="p-2 text-end">{fmtMoney(e.total)}</td>
                      {/* A posted entry balances (the database refuses otherwise), so its credit total is its debit total; a draft may not. */}
                      <td className="p-2 text-end">{fmtMoney(e.status === "draft" ? lines.reduce((s, l) => s + l.credit, 0) : e.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {isFromDocument(e) ? (
                <p className="text-sm text-muted-foreground" data-testid="from-document">
                  {t("accounting.journal.fromDocument", "From a document. It is posted automatically: correct the document, not this entry.")}
                </p>
              ) : null}
            </div>
          )}

          {e ? (
            <SheetFooter className="flex-row flex-wrap justify-end gap-2">
              {draft && canCreate ? (
                <>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={async () => {
                      if (await confirm({ title: t("accounting.journal.confirmDelete", "Delete this draft?"), destructive: true, confirmLabel: t("accounting.journal.delete", "Delete") })) {
                        await run(async () => { await deleteJournalEntry(e.id); onOpenChange(false); }, t("accounting.journal.toast.deleted", "Draft deleted."));
                      }
                    }}
                  >
                    {t("accounting.journal.delete", "Delete")}
                  </Button>
                  {onEdit ? <Button variant="outline" onClick={() => onEdit(e)}>{t("accounting.journal.edit", "Edit")}</Button> : null}
                </>
              ) : null}
              {draft && canPost ? (
                <Button loading={busy} onClick={() => void run(() => postJournalEntry(e.id, {}), t("accounting.journal.toast.posted", "Entry posted."))}>
                  {t("accounting.journal.post", "Post")}
                </Button>
              ) : null}
              {isReversible(e) && canPost ? (
                <Button variant="outline" onClick={() => setReversing(true)}>{t("accounting.journal.reverse", "Reverse")}</Button>
              ) : null}
            </SheetFooter>
          ) : null}
        </SheetContent>
      </Sheet>

      {e ? (
        <ReverseDialog
          open={reversing}
          onOpenChange={setReversing}
          entryRef={e.ref ?? ""}
          onConfirm={async ({ date, reason }) => {
            try {
              const reversal = await reverseJournalEntry(e.id, { date, reason });
              await invalidateAccounting();
              toast.success(t("accounting.journal.toast.reversed", "Entry reversed."));
              onOpenEntry(reversal.id);
            } catch (err) {
              toast.error(getErrorMessage(err));
              throw err;
            }
          }}
        />
      ) : null}
    </>
  );
}
