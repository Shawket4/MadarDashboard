/**
 * Payment schedule: what is due, grouped Overdue / This week / Next week /
 * Later (weeks start Saturday, set by the server), with the cash each needs.
 * Tick lines, see the cash they need, and schedule them as draft payments, one
 * per supplier and date.
 */
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { SectionHeader } from "@/components/app/section-header";
import { DatePicker } from "@/components/app/date-picker";
import { ErrorState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { scheduleSupplierPayments, useGetPayablesDue } from "@/data/api/generated/api";
import type { DueGroup, DueLine, SupplierPayment } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { useScope } from "@/data/scope/use-scope";
import { Cap } from "@/generated/capabilities";
import { useDialogAttemptKeys } from "@/lib/attempt-key";
import { useOrgId } from "@/hooks/use-org-id";
import { businessDate, fmtDate, fmtMoney } from "@/lib/format";
import { invalidatePayables, selectedCash } from "./lib";


const GROUP_KEY: Record<DueGroup, [string, string]> = {
  overdue: ["payables.schedule.overdue", "Overdue"],
  this_week: ["payables.schedule.thisWeek", "This week"],
  next_week: ["payables.schedule.nextWeek", "Next week"],
  later: ["payables.schedule.later", "Later"],
};

/** What is still to schedule on a line. */
export const toSchedule = (l: Pick<DueLine, "residual" | "scheduled">) => Math.max(0, l.residual - l.scheduled);

export function ScheduleTab() {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const { branchId } = useScope();
  const canCreate = useAuthz().can(Cap.purchasingPaymentsCreate);
  const q = useGetPayablesDue(orgId, { ...(branchId ? { branch_id: branchId } : {}) } as never, { query: { enabled: !!orgId } });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState(false);
  const [created, setCreated] = useState<SupplierPayment[]>([]);

  const all = useMemo(() => (q.data?.groups ?? []).flatMap((g) => g.lines), [q.data]);
  const cash = selectedCash(all, selected);
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  if (q.isError) return <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (q.isLoading) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="space-y-6">
      {(q.data?.groups ?? []).map((g) => (
        <section key={g.group} className="space-y-2" aria-label={t(GROUP_KEY[g.group][0], GROUP_KEY[g.group][1])}>
          <SectionHeader
            title={t(GROUP_KEY[g.group][0], GROUP_KEY[g.group][1])}
            count={g.lines.length}
            trailing={<span className="tabular-nums text-sm text-muted-foreground">{t("payables.col.cashNeeded", "Cash needed")}: {fmtMoney(g.cash_needed)}</span>}
          />
          {g.lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("payables.schedule.nothingDue", "Nothing due")}</p>
          ) : (
            <div className="divide-y rounded-2xl border">
              {g.lines.map((l) => (
                <label key={l.installment_id} className="flex items-center gap-3 p-3 text-sm">
                  <Checkbox checked={selected.has(l.installment_id)} onCheckedChange={() => toggle(l.installment_id)} disabled={!canCreate || toSchedule(l) === 0} aria-label={`${l.supplier_name} ${l.ref}`} />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{l.supplier_name}</div>
                    <div className="text-xs text-muted-foreground">
                      <bdi>{l.ref}</bdi>
                      {l.installments_of > 1 ? ` · ${t("payables.schedule.installmentOf", "instalment {{seq}} of {{count}}", { seq: l.seq, count: l.installments_of })}` : ""}
                      {l.scheduled > 0 ? ` · ${t("payables.schedule.alreadyScheduled", "{{amount}} already scheduled", { amount: fmtMoney(l.scheduled) })}` : ""}
                    </div>
                  </div>
                  <span className="text-muted-foreground">{fmtDate(l.due_date)}</span>
                  <span className="w-28 text-end tabular-nums">{fmtMoney(l.residual)}</span>
                </label>
              ))}
            </div>
          )}
        </section>
      ))}
      <p className="text-xs text-muted-foreground">{t("payables.schedule.heldLeftOut", "Bills on hold are left out.")}</p>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
        <div>
          <p className="text-sm text-muted-foreground">{t("payables.schedule.selectedCash", "Cash needed for the selected lines")}</p>
          <p className="text-xl font-semibold tabular-nums" data-testid="selected-cash">{fmtMoney(cash)}</p>
        </div>
        {canCreate ? <Button disabled={selected.size === 0} onClick={() => setDialog(true)}>{t("payables.action.schedulePayments", "Schedule payments…")}</Button> : null}
      </div>

      {created.length > 0 ? (
        <section className="space-y-2">
          <SectionHeader title={t("payables.schedule.scheduledAsDrafts", "Scheduled as draft payments")} count={created.length} />
          <div className="divide-y rounded-2xl border">
            {created.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3 text-sm">
                <bdi className="font-medium">{p.ref}</bdi>
                <span className="text-muted-foreground">{p.supplier_name} · {fmtDate(p.scheduled_for)}</span>
                <span className="tabular-nums">{fmtMoney(p.amount)}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <ScheduleDialog
        open={dialog}
        onOpenChange={setDialog}
        lines={all.filter((l) => selected.has(l.installment_id))}
        onDone={(ps) => { setCreated(ps); setSelected(new Set()); }}
      />
    </div>
  );
}

function ScheduleDialog({ open, onOpenChange, lines, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; lines: DueLine[]; onDone: (p: SupplierPayment[]) => void }) {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const keys = useDialogAttemptKeys(open);
  const [dates, setDates] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const suppliers = useMemo(() => {
    const m = new Map<string, { name: string; cash: number }>();
    for (const l of lines) m.set(l.supplier_id, { name: l.supplier_name, cash: (m.get(l.supplier_id)?.cash ?? 0) + toSchedule(l) });
    return [...m.entries()];
  }, [lines]);

  const submit = async () => {
    setBusy(true);
    try {
      const act = { items: lines.map((l) => ({ installment_id: l.installment_id, amount: toSchedule(l), scheduled_for: dates[l.supplier_id] || businessDate() })) };
      const made = await scheduleSupplierPayments(orgId, { ...act, client_ref: keys.keyFor(act) } as never);
      keys.settle(act);
      await invalidatePayables();
      toast.success(t("payables.toast.scheduled", "Draft payments scheduled: {{count}}.", { count: made.length }));
      onDone(made);
      onOpenChange(false);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("payables.action.schedulePayments", "Schedule payments…")}</DialogTitle>
          <DialogDescription>{t("payables.schedule.scheduledAsDrafts", "Scheduled as draft payments")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {suppliers.map(([id, s]) => (
            <div key={id} className="flex items-center justify-between gap-3 rounded-lg border p-2 text-sm">
              <div><div className="font-medium">{s.name}</div><div className="tabular-nums text-muted-foreground">{fmtMoney(s.cash)}</div></div>
              <DatePicker dateOnly value={dates[id] ?? businessDate()} onChange={(d) => setDates((p) => ({ ...p, [id]: d }))} aria-label={`${t("payables.schedule.pickDate", "Pay on")} ${s.name}`} />
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t("common.cancel", "Cancel")}</Button>
          <Button loading={busy} onClick={() => void submit()}>{t("payables.action.schedulePayments", "Schedule payments…")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
