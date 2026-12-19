import { useGetInventorySettings } from "@/data/api/generated/api";
import { useOrgId } from "@/hooks/use-org-id";
import type { TransferSettings } from "./transfers-lib";

/** The org's transfer switches, read once (cached). Absent fields = today's defaults (open, at cost, 24 h). */
export function useTransferSettings(): TransferSettings & { loaded: boolean } {
  const orgId = useOrgId();
  const q = useGetInventorySettings(orgId ?? "", { query: { enabled: !!orgId } });
  const d = (q.data ?? {}) as TransferSettings;
  return {
    transfer_rule: d.transfer_rule ?? "open",
    transfer_approve_over: d.transfer_approve_over ?? null,
    transfer_partial_receive: d.transfer_partial_receive ?? false,
    transfer_difference_review: d.transfer_difference_review ?? false,
    transfer_pricing: d.transfer_pricing ?? "cost",
    transfer_markup_bp: d.transfer_markup_bp ?? 0,
    transfer_overdue_hours: d.transfer_overdue_hours ?? 24,
    loaded: !!q.data,
  };
}
