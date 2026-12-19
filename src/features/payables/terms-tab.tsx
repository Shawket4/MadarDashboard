import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { ListChecks } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { useConfirm } from "@/components/app/confirm-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { deletePaymentTerm, useListPaymentTerms } from "@/data/api/generated/api";
import type { PaymentTerm, PaymentTermLine } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { fmtMoney } from "@/lib/format";
import { fmtBp, invalidatePayables } from "./lib";
import { TermDialog } from "./term-dialog";

/** "50% 15 days after the bill date, the rest ..." */
export function lineText(l: PaymentTermLine, last: boolean, t: (k: string, f: string, o?: Record<string, unknown>) => string): string {
  const share = last ? t("payables.terms.rest", "The rest") : l.kind === "percent" ? fmtBp(l.percent_bp ?? 0) : fmtMoney(l.amount ?? 0);
  const when = t(`payables.terms.due.${l.due_mode}`, { days_after: "{{days}} days after the bill date", end_of_month_plus: "End of month + {{days}} days", day_of_next_month: "Day {{day}} of next month" }[l.due_mode], { days: l.days, day: l.day_of_month ?? 1 });
  return `${share}: ${when}`;
}

export function TermsTab({ newOpen, onNewOpenChange }: { newOpen: boolean; onNewOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const confirm = useConfirm();
  const canEdit = useAuthz().can(Cap.purchasingBillsPost);
  const q = useListPaymentTerms(orgId, { query: { enabled: !!orgId } });
  const [edit, setEdit] = useState<PaymentTerm | null>(null);

  const columns = useMemo<ColumnDef<PaymentTerm>[]>(() => [
    { accessorKey: "name", header: t("payables.terms.name", "Name"), meta: { label: t("payables.terms.name", "Name"), phone: "title" }, cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    {
      id: "lines",
      header: t("payables.terms.lines", "Instalments"),
      meta: { label: t("payables.terms.lines", "Instalments") },
      cell: ({ row }) => <div className="space-y-0.5 text-sm">{row.original.lines.map((l, i) => <div key={l.id}>{lineText(l, i === row.original.lines.length - 1, t as never)}</div>)}</div>,
    },
    { id: "active", header: t("payables.col.status", "Status"), meta: { label: t("payables.col.status", "Status") }, cell: ({ row }) => (row.original.is_active ? t("payables.terms.active", "Active") : t("payables.terms.inactive", "Inactive")) },
  ], [t]);

  return (
    <>
      <DataTable
        columns={columns}
        data={q.data ?? []}
        loading={q.isLoading}
        error={q.error}
        onRetry={() => void q.refetch()}
        getRowId={(x) => x.id}
        onRowClick={canEdit ? setEdit : undefined}
        rowActions={canEdit ? (x) => (
          <Button size="sm" variant="ghost" onClick={async () => {
            if (!(await confirm({ title: x.name, destructive: true, confirmLabel: t("common.delete", "Delete") }))) return;
            try { await deletePaymentTerm(x.id); await invalidatePayables(); } catch (e) { toast.error(getErrorMessage(e)); }
          }}>{t("common.delete", "Delete")}</Button>
        ) : undefined}
        emptyState={<EmptyState icon={ListChecks} title={t("payables.terms.empty", "No payment terms yet.")} />}
      />
      <TermDialog open={newOpen || !!edit} onOpenChange={(o) => { if (!o) { onNewOpenChange(false); setEdit(null); } }} term={edit} />
    </>
  );
}
