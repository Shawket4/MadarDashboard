/** Payments: Ref / Supplier / Method / Date / Amount / Status, with post, cancel and reverse. */
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { Banknote } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { useConfirm } from "@/components/app/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { cancelSupplierPayment, postSupplierPayment, putPaymentAllocations, reverseSupplierPayment, useListSupplierPayments } from "@/data/api/generated/api";
import type { SupplierPayment } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { useListFilters, tableStateFrom } from "@/data/scope/use-list-filters";
import { useScope } from "@/data/scope/use-scope";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { businessDate, fmtDate, fmtMoney } from "@/lib/format";
import { invalidatePayables } from "./lib";
import { PaymentStatusPill, useSupplierOptions } from "./parts";
import { AllocationsDialog } from "./allocations-dialog";
import { ReasonDialog } from "./reason-dialog";
import { payablesSearch } from "./search";

export function setAgainstText(p: SupplierPayment, t: (k: string, f: string, o?: Record<string, unknown>) => string): string {
  const refs = [...new Set(p.allocations.filter((a) => !a.released_on).map((a) => a.to_ref))];
  if (refs.length === 0) return t("payables.pay.onAccountOnly", "On account");
  return t("payables.pay.setAgainstRef", "Set against {{refs}}", { refs: refs.join(", ") });
}

export function PaymentsTab() {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const { branchId } = useScope();
  const authz = useAuthz();
  const confirm = useConfirm();
  const canPost = authz.can(Cap.purchasingPaymentsPost);
  const canCreate = authz.can(Cap.purchasingPaymentsCreate);
  const filters = useListFilters(payablesSearch);
  const f = filters.values;
  const suppliers = useSupplierOptions();
  const q = useListSupplierPayments(orgId, { ...(f.status !== "all" ? { status: f.status } : {}), ...(f.supplier ? { supplier_id: f.supplier } : {}), ...(branchId ? { branch_id: branchId } : {}), limit: 500 } as never, { query: { enabled: !!orgId } });
  const [reversing, setReversing] = useState<SupplierPayment | null>(null);
  const [editing, setEditing] = useState<SupplierPayment | null>(null);

  const act = async (fn: () => Promise<unknown>, done: string) => {
    try { await fn(); await invalidatePayables(); toast.success(done); } catch (e) { toast.error(getErrorMessage(e)); }
  };

  const columns = useMemo<ColumnDef<SupplierPayment>[]>(() => [
    { accessorKey: "ref", header: t("payables.col.ref", "Ref"), meta: { label: t("payables.col.ref", "Ref"), phone: "title" }, cell: ({ row }) => <bdi className="font-medium">{row.original.ref}</bdi> },
    {
      accessorKey: "supplier_name",
      header: t("payables.col.supplier", "Supplier"),
      meta: { label: t("payables.col.supplier", "Supplier") },
      cell: ({ row }) => (
        <div>{row.original.supplier_name}<div className="text-xs text-muted-foreground">{setAgainstText(row.original, t as never)}</div></div>
      ),
    },
    { accessorKey: "method", header: t("payables.col.method", "Method"), meta: { label: t("payables.col.method", "Method") }, cell: ({ row }) => t(`payables.method.${row.original.method}`, row.original.method) },
    {
      id: "date",
      header: t("payables.col.date", "Date"),
      meta: { label: t("payables.col.date", "Date"), numeric: true },
      cell: ({ row }) => fmtDate(row.original.paid_on ?? row.original.scheduled_for ?? row.original.created_at),
    },
    { accessorKey: "amount", header: t("payables.col.amount", "Amount"), meta: { label: t("payables.col.amount", "Amount"), numeric: true }, cell: ({ row }) => fmtMoney(row.original.amount) },
    { accessorKey: "status", header: t("payables.col.status", "Status"), meta: { label: t("payables.col.status", "Status") }, cell: ({ row }) => <PaymentStatusPill status={row.original.status} /> },
  ], [t]);

  return (
    <>
      <DataTable
        columns={columns}
        data={q.data?.items ?? []}
        loading={q.isLoading}
        error={q.error}
        onRetry={() => void q.refetch()}
        getRowId={(p) => p.id}
        urlState={tableStateFrom(filters)}
        rowActions={(p) => (
          <div className="flex justify-end gap-1">
            {p.status === "draft" && canPost ? <Button size="sm" variant="outline" onClick={() => void act(() => postSupplierPayment(p.id, { paid_on: businessDate() }), t("payables.toast.posted", "Posted."))}>{t("payables.action.postPayment", "Post payment")}</Button> : null}
            {p.status === "draft" && canCreate ? <Button size="sm" variant="ghost" onClick={async () => { if (await confirm({ title: t("payables.confirm.cancelDraft", "Cancel this draft? It stays in the list as cancelled."), destructive: true, confirmLabel: t("payables.action.cancelDraft", "Cancel draft") })) void act(() => cancelSupplierPayment(p.id), t("payables.toast.saved", "Saved.")); }}>{t("payables.action.cancelDraft", "Cancel draft")}</Button> : null}
            {(p.status === "draft" ? canCreate : p.status === "posted" && canPost) ? <Button size="sm" variant="ghost" onClick={() => setEditing(p)}>{t("payables.action.editAllocations", "Change what it is set against")}</Button> : null}
            {p.status === "posted" && canPost ? <Button size="sm" variant="ghost" onClick={() => setReversing(p)}>{t("payables.action.reverse", "Reverse")}</Button> : null}
          </div>
        )}
        toolbar={
          <>
            <Select value={f.status} onValueChange={(v) => filters.set({ status: v as typeof f.status })}>
              <SelectTrigger className="h-9 w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("inventory.purchasing.allStatuses", "All statuses")}</SelectItem>
                {(["draft", "posted", "reversed", "cancelled"] as const).map((s) => <SelectItem key={s} value={s}>{t(`payables.status.${s}`, s)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={f.supplier || "all"} onValueChange={(v) => filters.set({ supplier: v === "all" ? "" : v })}>
              <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("payables.col.supplier", "Supplier")}</SelectItem>
                {suppliers.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </>
        }
        emptyState={<EmptyState icon={Banknote} title={t("payables.empty.payments", "No payments yet.")} />}
      />
      {editing ? (
        <AllocationsDialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          title={editing.ref}
          supplierId={editing.supplier_id}
          capacity={editing.amount}
          current={editing.allocations}
          counted={editing.status !== "draft"}
          save={(allocations) => putPaymentAllocations(editing.id, { allocations })}
        />
      ) : null}
      {reversing ? (
        <ReasonDialog
          open
          onOpenChange={(o) => !o && setReversing(null)}
          title={t("payables.confirm.reverseTitle", "Reverse {{ref}}?", { ref: reversing.ref })}
          description={t("payables.confirm.reversePayment", "Its bills open up again, and the reversal shows on the statement on the day it happened.")}
          label={t("payables.field.reason", "Reason")}
          required
          destructive
          confirmLabel={t("payables.action.reverse", "Reverse")}
          onConfirm={(reason) => act(() => reverseSupplierPayment(reversing.id, { reason, date: businessDate() }), t("payables.toast.reversed", "Reversed."))}
        />
      ) : null}
    </>
  );
}
