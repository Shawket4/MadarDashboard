import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { Combobox } from "@/components/app/combobox";
import { StatusPill } from "@/components/app/status-pill";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useListBranches, useListSuppliers } from "@/data/api/generated/api";
import { useAuthz } from "@/data/authz/use-authz";
import { useScope } from "@/data/scope/use-scope";
import type { DocStatus, PayState, PaymentStatus, SupplierDoc } from "@/data/api/generated/models";
import { useOrgId } from "@/hooks/use-org-id";
import { DOC_STATUS_TONES, PAYMENT_STATUS_TONES, PAY_STATE_TONES } from "./lib";

export const CENTRAL = "central";

export function DocStatusPill({ doc }: { doc: Pick<SupplierDoc, "status" | "on_hold" | "pay_state"> }) {
  const { t } = useTranslation();
  if (doc.status === "posted" && doc.on_hold) {
    return <StatusPill popOn="hold" tone="warning">{t("payables.onHold", "On hold")}</StatusPill>;
  }
  if (doc.status === "posted" && doc.pay_state) return <PayStatePill state={doc.pay_state} />;
  return <StatusPill popOn={doc.status} tone={DOC_STATUS_TONES[doc.status as DocStatus]}>{t(`payables.status.${doc.status}`, doc.status)}</StatusPill>;
}

export function PayStatePill({ state }: { state: PayState }) {
  const { t } = useTranslation();
  const fb = { not_paid: "Not paid", partial: "Part paid", paid: "Paid" }[state];
  return <StatusPill popOn={state} tone={PAY_STATE_TONES[state]}>{t(`payables.payState.${state}`, fb)}</StatusPill>;
}

export function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  const { t } = useTranslation();
  return <StatusPill popOn={status} tone={PAYMENT_STATUS_TONES[status]}>{t(`payables.status.${status}`, status)}</StatusPill>;
}

/** Active suppliers of the organisation, as combobox options. */
export function useSupplierOptions() {
  const orgId = useOrgId() ?? "";
  const q = useListSuppliers(orgId, { query: { enabled: !!orgId } });
  const options = useMemo(() => (q.data ?? []).filter((s) => s.is_active).map((s) => ({ value: s.id, label: s.name })), [q.data]);
  return { ...q, options, byId: useMemo(() => new Map((q.data ?? []).map((s) => [s.id, s])), [q.data]) };
}

export function useBranchOptions() {
  const orgId = useOrgId() ?? "";
  const q = useListBranches({ org_id: orgId }, { query: { enabled: !!orgId } });
  const options = useMemo(() => (q.data ?? []).map((b) => ({ value: b.id, label: b.name })), [q.data]);
  return { ...q, options };
}

export function SupplierPicker({ value, onChange, placeholder, disabled }: { value: string | null; onChange: (id: string) => void; placeholder?: string; disabled?: boolean }) {
  const { t } = useTranslation();
  const { options } = useSupplierOptions();
  return <Combobox options={options} value={value} onChange={onChange} disabled={disabled} placeholder={placeholder ?? t("payables.statement.pickSupplier", "Pick a supplier")} />;
}

/** Central (no branch) or one branch. `value` null = central. */
/**
 * May this person leave a document central (no branch)? Only an org-wide
 * caller: the owner, the platform or an org admin. Anyone else must tag one
 * of their own branches (the server refuses otherwise, BRANCH_TAG_REQUIRED).
 */
export function useCentralAllowed(): boolean {
  const authz = useAuthz();
  return authz.owner || authz.platform || authz.roleKinds.includes("org_admin");
}

/**
 * The branch tag a new document or payment starts with: the dashboard's
 * current branch; with "All branches", central for an org-wide caller, else
 * the first branch the picker lists (the same rule as the Flutter dashboard).
 */
export function useDefaultBranchTag(): string | null {
  const central = useCentralAllowed();
  const { branchId } = useScope();
  const { options } = useBranchOptions();
  if (branchId) return branchId;
  if (central) return null;
  return options[0]?.value ?? null;
}

export function BranchTagSelect({ value, onChange, disabled }: { value: string | null; onChange: (id: string | null) => void; disabled?: boolean }) {
  const { t } = useTranslation();
  const { options } = useBranchOptions();
  const central = useCentralAllowed();
  return (
    <Select value={value ?? CENTRAL} onValueChange={(v) => onChange(v === CENTRAL ? null : v)} disabled={disabled}>
      <SelectTrigger aria-label={t("payables.field.branch", "Branch tag")}><SelectValue /></SelectTrigger>
      <SelectContent>
        {central ? <SelectItem value={CENTRAL}>{t("payables.field.central", "Central (no branch)")}</SelectItem> : null}
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

/** "PO-230 · Factory" / "7 orders · Branch A": what a bill row says under its ref. */
export function docSource(d: Pick<SupplierDoc, "purchase_orders" | "delivered_to">, t: (k: string, f: string, o?: Record<string, unknown>) => string): string {
  const pos = d.purchase_orders;
  const left = pos.length === 0 ? "" : pos.length === 1 ? (pos[0].reference ?? "") : t("payables.ordersCount", "{{count}} orders", { count: pos.length });
  return [left, d.delivered_to.join(", ")].filter(Boolean).join(" · ");
}
