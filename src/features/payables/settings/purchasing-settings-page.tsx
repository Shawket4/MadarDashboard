/**
 * Settings > Purchasing (S9-S12): the approval line for purchase orders, what a
 * bill is matched against, the price tolerance and whether a warning needs an
 * approver. The owner saves it (`org.settings.edit`); anyone else reads it.
 * The tolerance is typed in percent and travels as basis points.
 */
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { ErrorState } from "@/components/app/empty-state";
import { SegmentedControl } from "@/components/app/segmented-control";
import { MoneyField } from "@/components/inputs/money-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { getGetPurchasingSettingsQueryKey, putPurchasingSettings, useGetPurchasingSettings } from "@/data/api/generated/api";
import type { BillControl } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { queryClient } from "@/data/api/query";
import { useAuthz } from "@/data/authz/use-authz";
import { PaneHeader } from "@/features/settings/pane-header";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { bpToPercentText, percentTextToBp } from "../lib";

export function PurchasingSettingsPage() {
  const { t } = useTranslation();
  const orgId = useOrgId() ?? "";
  const authz = useAuthz();
  const canEdit = authz.can(Cap.orgSettingsEdit);
  const q = useGetPurchasingSettings(orgId, { query: { enabled: !!orgId } });

  const [limit, setLimit] = useState<number | null>(null);
  const [noLimit, setNoLimit] = useState(true);
  const [control, setControl] = useState<BillControl>("received");
  const [tol, setTol] = useState("2");
  const [blocks, setBlocks] = useState(false);
  const [busy, setBusy] = useState(false);

  const data = q.data;
  useEffect(() => {
    if (!data) return;
    setNoLimit(data.po_approve_over == null);
    setLimit(data.po_approve_over ?? null);
    setControl(data.bill_control);
    setTol(bpToPercentText(data.bill_price_tolerance_bp));
    setBlocks(data.bill_match_blocks);
  }, [data]);

  const tolBp = percentTextToBp(tol);
  const valid = tolBp !== null && (noLimit || (limit !== null && limit >= 0));

  const save = async () => {
    if (!valid || tolBp === null) return;
    setBusy(true);
    try {
      await putPurchasingSettings(orgId, {
        po_approve_over: noLimit ? null : limit,
        bill_control: control,
        bill_price_tolerance_bp: tolBp,
        bill_match_blocks: blocks,
      });
      await queryClient.invalidateQueries({ queryKey: getGetPurchasingSettingsQueryKey(orgId) });
      toast.success(t("payables.toast.saved", "Saved."));
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PaneHeader
        title={t("payables.settings.title", "Purchasing")}
        description={canEdit ? t("payables.settings.desc", "Approval and bill rules for suppliers and payables.") : t("payables.settings.readOnly", "Only the owner can change this.")}
      />
      {q.isError ? (
        <ErrorState title={getErrorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : q.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <Card>
          <CardContent className="space-y-6 pt-6">
            <div className="space-y-2">
              <Label>{t("payables.settings.poApproveOver", "Orders above this total need approval")}</Label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-48">
                  <MoneyField value={limit} onChange={setLimit} disabled={!canEdit || noLimit} aria-label={t("payables.settings.poApproveOver", "Orders above this total need approval")} />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={noLimit} disabled={!canEdit} onCheckedChange={setNoLimit} aria-label={t("payables.settings.poApproveNone", "No limit")} />
                  {t("payables.settings.poApproveNone", "No limit")}
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t("payables.settings.billControl", "Bill what was")}</Label>
              <SegmentedControl<BillControl>
                aria-label={t("payables.settings.billControl", "Bill what was")}
                value={control}
                onChange={(v) => canEdit && setControl(v)}
                options={[
                  { value: "received", label: t("payables.settings.billControlReceived", "Received") },
                  { value: "ordered", label: t("payables.settings.billControlOrdered", "Ordered") },
                ]}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="po-tol">{t("payables.settings.tolerance", "Price tolerance on bills")}</Label>
              <div className="flex items-center gap-2">
                <Input id="po-tol" inputMode="decimal" className="w-28 tabular" value={tol} disabled={!canEdit} aria-invalid={tolBp === null || undefined} onChange={(e) => setTol(e.target.value)} />
                <span className="text-sm text-muted-foreground">%</span>
              </div>
            </div>

            <label className="flex items-center justify-between gap-4 text-sm">
              <span>{t("payables.settings.matchBlocks", "A bill with a warning needs an approver to post")}</span>
              <Switch checked={blocks} disabled={!canEdit} onCheckedChange={setBlocks} aria-label={t("payables.settings.matchBlocks", "A bill with a warning needs an approver to post")} />
            </label>

            {canEdit ? (
              <div className="flex justify-end">
                <Button loading={busy} disabled={!valid} onClick={() => void save()}>{t("common.save", "Save")}</Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
