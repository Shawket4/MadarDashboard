/**
 * A manual journal entry: new, or a draft being finished. Date, kind (manual or
 * opening balance), memo and a grid of lines (account, debit, credit, branch,
 * supplier, label) with live totals. "Save draft" keeps it unposted; "Post"
 * books it and needs `accounting.entries.post` plus equal sides.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";

import { Combobox } from "@/components/app/combobox";
import { SegmentedControl } from "@/components/app/segmented-control";
import { DateField } from "@/components/inputs/date-field";
import { MoneyField } from "@/components/inputs/money-field";
import { useLang } from "@/components/inputs/use-lang";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { createJournalEntry, postJournalEntry, updateJournalEntry, useGetAccountingSettings, useListAccounts, useListBranches, useListSuppliers } from "@/data/api/generated/api";
import type { JournalEntry } from "@/data/api/generated/models";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { useAttemptKeys } from "@/lib/attempt-key";
import { businessDate, fmtDate, fmtMoney } from "@/lib/format";
import { accErrorMessage, accountName, invalidateAccounting } from "../accounts/lib";
import { blankRow, dayBefore, fillBalancingLine, isBlank, isUsable, toLineInputs, totals, withCredit, withDebit, type EntryRow } from "./entry-math";

const NONE = "__none";
type Kind = "manual" | "opening";

export interface ManualEntryDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** A draft to edit; absent = a new entry. */
  entry?: JournalEntry;
}

export function ManualEntryDialog({ open, onOpenChange, entry }: ManualEntryDialogProps) {
  const { t } = useTranslation();
  const { lang } = useLang();
  const orgId = useOrgId() ?? "";
  const authz = useAuthz();
  const canCreate = authz.can(Cap.accountingEntriesCreate);
  const canPost = authz.can(Cap.accountingEntriesPost);

  const seq = useRef(0);
  const nextKey = () => ++seq.current;
  const [date, setDate] = useState("");
  const [kind, setKind] = useState<Kind>("manual");
  const [memo, setMemo] = useState("");
  const [rows, setRows] = useState<EntryRow[]>([]);
  const [busy, setBusy] = useState<"draft" | "post" | null>(null);
  // One key per act (the same entry tried again keeps its key; a changed entry
  // gets a new one): a double click or a retry after a lost answer never books
  // it twice (`@/lib/attempt-key`, held to it by idempotency-keys.test.ts).
  const keys = useAttemptKeys();

  const settings = useGetAccountingSettings(orgId, { query: { enabled: !!orgId && open } });
  const accountsQ = useListAccounts(orgId, {}, { query: { enabled: !!orgId && open } });
  const branchesQ = useListBranches({ org_id: orgId }, { query: { enabled: !!orgId && open } });
  const suppliersQ = useListSuppliers(orgId, { query: { enabled: !!orgId && open } });
  const startDate = settings.data?.start_date ?? null;
  const lockDate = settings.data?.lock_date ?? null;

  const accounts = useMemo(() => (accountsQ.data ?? []).filter((a) => a.is_active), [accountsQ.data]);
  const accountOptions = useMemo(
    () => accounts.map((a) => ({ value: a.id, label: `${a.code} · ${accountName(a, lang)}`, keywords: `${a.code} ${a.name_en} ${a.name_ar}` })),
    [accounts, lang],
  );
  const openingAccount = useMemo(
    () => accounts.find((a) => a.template_key === "opening_balance") ?? accounts.find((a) => a.subtype === "opening_balance"),
    [accounts],
  );
  const branches = branchesQ.data ?? [];
  const suppliers = (suppliersQ.data ?? []).filter((s) => s.is_active);

  useEffect(() => {
    if (!open) return;
    keys.reset();
    seq.current = 0;
    setDate(entry?.date ?? businessDate());
    setKind(entry?.kind === "opening" ? "opening" : "manual");
    setMemo(entry?.memo ?? "");
    setRows(
      entry && entry.lines.length > 0
        ? entry.lines.map((l) => ({
            key: nextKey(),
            account_id: l.account_id,
            debit: l.debit > 0 ? l.debit : null,
            credit: l.credit > 0 ? l.credit : null,
            branch_id: l.branch_id ?? null,
            supplier_id: l.supplier_id ?? null,
            label: l.label ?? "",
          }))
        : [blankRow(nextKey()), blankRow(nextKey())],
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, entry]);

  const pickKind = (k: Kind) => {
    setKind(k);
    // An opening entry sits the day before the books start.
    if (!entry) setDate(k === "opening" && startDate ? dayBefore(startDate) : businessDate());
  };

  const set = (key: number, patch: Partial<EntryRow> | ((r: EntryRow) => EntryRow)) =>
    setRows((p) => p.map((r) => (r.key === key ? (typeof patch === "function" ? patch(r) : { ...r, ...patch }) : r)));

  const tot = totals(rows);
  const usable = rows.filter(isUsable);
  // Every line the person touched must be complete; untouched lines are dropped.
  const complete = rows.every((r) => isBlank(r) || isUsable(r));
  const canSaveDraft = canCreate && date !== "" && usable.length >= 1 && complete && busy === null;
  const canPostNow = canPost && canCreate && date !== "" && tot.balanced && complete && busy === null;
  const locked = !!lockDate && date !== "" && date <= lockDate;
  const beforeStart = !!startDate && date !== "" && date < startDate && !(kind === "opening" && date === dayBefore(startDate));

  const submit = async (post: boolean) => {
    const lines = toLineInputs(rows);
    setBusy(post ? "post" : "draft");
    try {
      if (entry) {
        await updateJournalEntry(entry.id, { date, memo: memo.trim(), lines });
        if (post) await postJournalEntry(entry.id, {});
      } else {
        const act = { orgId, date, memo: memo.trim(), kind, lines, post };
        await createJournalEntry(orgId, { date, memo: memo.trim() || undefined, kind, lines, post, client_ref: keys.keyFor(act) });
        keys.settle(act);
      }
      await invalidateAccounting();
      toast.success(post ? t("accounting.entry.posted", "Entry posted.") : t("accounting.entry.draftSaved", "Draft saved."));
      onOpenChange(false);
    } catch (e) {
      // A draft that saved but did not post is still a saved draft: show the list as it is.
      if (entry) void invalidateAccounting();
      toast.error(accErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>{entry ? t("accounting.entry.editTitle", "Edit draft entry") : t("accounting.entry.newTitle", "New journal entry")}</DialogTitle>
          <DialogDescription>{t("accounting.entry.desc", "Every line is a debit or a credit. The entry can be posted when both sides are equal.")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="je-date">{t("accounting.common.date", "Date")}</Label>
              <DateField id="je-date" value={date} onChange={setDate} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("accounting.entry.kind", "Kind")}</Label>
              <SegmentedControl<Kind>
                aria-label={t("accounting.entry.kind", "Kind")}
                value={kind}
                onChange={(k) => !entry && pickKind(k)}
                options={[
                  { value: "manual", label: t("accounting.entryKinds.manual", "Manual") },
                  { value: "opening", label: t("accounting.entry.openingBalance", "Opening balance") },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="je-memo">{t("accounting.common.memo", "Memo")}</Label>
              <Input id="je-memo" value={memo} onChange={(e) => setMemo(e.target.value)} />
            </div>
          </div>

          {locked ? <p role="alert" className="text-sm text-destructive">{t("errors.codes.ACC_DATE_LOCKED", "The books are locked up to {{lock_date}}. Pick a later date.", { lock_date: fmtDate(lockDate) })}</p> : null}
          {beforeStart ? <p role="alert" className="text-sm text-destructive">{t("errors.codes.ACC_BEFORE_START", "This date is before the accounting start date.")}</p> : null}

          {kind === "opening" ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-secondary/40 p-3 text-sm">
              <p className="max-w-prose">
                {t("accounting.entry.openingExplain", "Enter the balances you start with. The counterpart is \"Opening balance equity\", so the entry balances.")}
              </p>
              <Button
                variant="outline"
                size="sm"
                disabled={!openingAccount || tot.diff === 0}
                onClick={() => openingAccount && setRows((p) => fillBalancingLine(p, openingAccount.id, nextKey))}
              >
                {t("accounting.entry.fillBalancing", "Fill the balancing line")}
              </Button>
            </div>
          ) : null}

          <div className="space-y-2">
            {rows.map((r, i) => (
              <div key={r.key} className="space-y-2 rounded-lg border p-2" data-testid="entry-line">
                <div className="grid grid-cols-2 items-end gap-2 lg:grid-cols-12">
                  <div className="col-span-2 space-y-1 lg:col-span-4">
                    {i === 0 ? <Label className="text-xs">{t("accounting.common.account", "Account")}</Label> : null}
                    <Combobox
                      options={accountOptions}
                      value={r.account_id}
                      onChange={(v) => set(r.key, { account_id: v })}
                      placeholder={t("accounting.entry.pickAccount", "Pick an account")}
                      aria-label={t("accounting.common.account", "Account")}
                    />
                  </div>
                  <div className="space-y-1 lg:col-span-2">
                    {i === 0 ? <Label className="text-xs">{t("accounting.common.debit", "Debit")}</Label> : null}
                    <MoneyField value={r.debit} onChange={(v) => set(r.key, (x) => withDebit(x, v))} allowEmpty aria-label={t("accounting.common.debit", "Debit")} />
                  </div>
                  <div className="space-y-1 lg:col-span-2">
                    {i === 0 ? <Label className="text-xs">{t("accounting.common.credit", "Credit")}</Label> : null}
                    <MoneyField value={r.credit} onChange={(v) => set(r.key, (x) => withCredit(x, v))} allowEmpty aria-label={t("accounting.common.credit", "Credit")} />
                  </div>
                  <div className="space-y-1 lg:col-span-2">
                    {i === 0 ? <Label className="text-xs">{t("accounting.common.branch", "Branch")}</Label> : null}
                    <Select value={r.branch_id ?? NONE} onValueChange={(v) => set(r.key, { branch_id: v === NONE ? null : v })}>
                      <SelectTrigger aria-label={t("accounting.common.branch", "Branch")}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>{t("accounting.entry.noBranch", "No branch")}</SelectItem>
                        {branches.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1 lg:col-span-1">
                    {i === 0 ? <Label className="text-xs">{t("accounting.common.supplier", "Supplier")}</Label> : null}
                    <Select value={r.supplier_id ?? NONE} onValueChange={(v) => set(r.key, { supplier_id: v === NONE ? null : v })}>
                      <SelectTrigger aria-label={t("accounting.common.supplier", "Supplier")}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>{t("accounting.entry.noSupplier", "No supplier")}</SelectItem>
                        {suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex justify-end lg:col-span-1">
                    <Button variant="ghost" size="icon-sm" aria-label={t("accounting.entry.removeLine", "Remove line")} disabled={rows.length <= 2} onClick={() => setRows((p) => p.filter((x) => x.key !== r.key))}>
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>
                <Input
                  value={r.label}
                  placeholder={t("accounting.entry.label", "Line label (optional)")}
                  aria-label={t("accounting.entry.label", "Line label (optional)")}
                  onChange={(e) => set(r.key, { label: e.target.value })}
                />
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setRows((p) => [...p, blankRow(nextKey())])}>
              <Plus className="size-4" /> {t("accounting.entry.addLine", "Add line")}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary/50 px-3 py-2 text-sm" data-testid="entry-totals">
            <div className="flex gap-6 tabular">
              <span>{t("accounting.common.debit", "Debit")}: <strong>{fmtMoney(tot.debit)}</strong></span>
              <span>{t("accounting.common.credit", "Credit")}: <strong>{fmtMoney(tot.credit)}</strong></span>
            </div>
            {tot.diff !== 0 ? (
              <span role="status" className="font-medium text-destructive">
                {t("accounting.entry.outOfBalance", "Out of balance by {{amount}}", { amount: fmtMoney(Math.abs(tot.diff)) })}
              </span>
            ) : tot.debit > 0 ? (
              <span role="status" className="font-medium text-success">{t("accounting.entry.balanced", "Balanced")}</span>
            ) : null}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button variant="secondary" loading={busy === "draft"} disabled={!canSaveDraft} onClick={() => void submit(false)}>
            {t("accounting.entry.saveDraft", "Save draft")}
          </Button>
          <Button loading={busy === "post"} disabled={!canPostNow} onClick={() => void submit(true)}>
            {t("accounting.entry.post", "Post")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
