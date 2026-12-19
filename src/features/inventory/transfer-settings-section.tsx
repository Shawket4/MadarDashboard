import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/toast";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SegmentedControl } from "@/components/app/segmented-control";
import { MoneyField, NumberField } from "@/components/inputs";
import type { OrgInventorySettings } from "@/data/api/generated/models";
import { updateInventorySettings } from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { invalidateInventory } from "./lib";
import { groupByKind, bpToPct, buildSettingsPatch, pctToBp, type TransferSettingsForm } from "./transfers-lib";

// The transfer fields of OrgInventorySettings arrive with the regenerated client (C4).
interface Wire {
  transfer_rule?: string;
  transfer_approve_over?: number | null;
  transfer_partial_receive?: boolean;
  transfer_difference_review?: boolean;
  transfer_pricing?: string;
  transfer_markup_bp?: number;
  transfer_overdue_hours?: number;
  transfer_location_markups?: { branch_id: string; branch_name: string; kind?: string; markup_bp: number | null }[];
  stocktake_variance_threshold_pct: number;
}

export const formFromSettings = (d: Wire): TransferSettingsForm => ({
  transfer_rule: d.transfer_rule ?? "open",
  transfer_approve_over: d.transfer_approve_over ?? null,
  transfer_partial_receive: d.transfer_partial_receive ?? false,
  transfer_difference_review: d.transfer_difference_review ?? false,
  transfer_pricing: d.transfer_pricing ?? "cost",
  transfer_markup_bp: d.transfer_markup_bp ?? 0,
  transfer_overdue_hours: d.transfer_overdue_hours ?? 24,
  markups: Object.fromEntries((d.transfer_location_markups ?? []).map((m) => [m.branch_id, m.markup_bp ?? null])),
});

/** Inventory ▸ Settings ▸ Transfers: the org's switches. Save sends only what changed (plus the variance pct, required on PUT). */
export function TransferSettingsSection({ orgId, settings }: { orgId: string; settings: OrgInventorySettings | undefined }) {
  const { t } = useTranslation();
  const wire = settings as unknown as Wire | undefined;
  const saved = useMemo(() => (wire ? formFromSettings(wire) : null), [wire]);
  const [form, setForm] = useState<TransferSettingsForm | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (saved) setForm(saved); }, [saved]);
  if (!wire || !saved || !form) return null;

  const set = (patch: Partial<TransferSettingsForm>) => setForm({ ...form, ...patch });
  const patch = buildSettingsPatch(saved, form, wire.stocktake_variance_threshold_pct);
  const dirty = Object.keys(patch).length > 1;
  const costPlus = form.transfer_pricing === "cost_plus";
  const places = wire.transfer_location_markups ?? [];

  const save = async () => {
    setBusy(true);
    try {
      await updateInventorySettings(orgId, patch as never);
      await invalidateInventory();
      toast.success(t("inventory.settings.transfers.saved", "Transfer settings saved"));
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const hintClass = "block text-xs text-muted-foreground";
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle className="text-base">{t("inventory.settings.transfers.title", "Transfers")}</CardTitle>
        <CardDescription>{t("inventory.settings.transfers.subtitle", "How stock moves between your places. Every line starts at today's behaviour.")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-1.5">
          <Label>{t("inventory.settings.transfers.rule", "Transfer rule")}</Label>
          <SegmentedControl
            value={form.transfer_rule as "open" | "request_accept"}
            onChange={(v) => set({ transfer_rule: v })}
            aria-label={t("inventory.settings.transfers.rule", "Transfer rule")}
            options={[
              { value: "open", label: t("inventory.settings.transfers.ruleOpen", "Open") },
              { value: "request_accept", label: t("inventory.settings.transfers.ruleRequestAccept", "Request and accept") },
            ]}
          />
          <span className={hintClass}>
            {form.transfer_rule === "open"
              ? t("inventory.settings.transfers.ruleOpenHint", "Either side can start a transfer, and the sender can send at once, as today.")
              : t("inventory.settings.transfers.ruleRequestAcceptHint", "No stock moves until both sides agree. Whoever starts a transfer, the other side accepts it.")}
          </span>
        </div>

        <div className="max-w-64 space-y-1.5">
          <Label>{t("inventory.settings.transfers.approveOver", "Accepting above this value needs an approver")}</Label>
          <MoneyField value={form.transfer_approve_over} onChange={(v) => set({ transfer_approve_over: v })} allowEmpty min={1} />
          <span className={hintClass}>{t("inventory.settings.transfers.approveOverHint", "Leave empty for no limit. Approvers are the owner and admins, and anyone you give the approver right.")}</span>
        </div>

        <label className="flex items-start gap-3 text-sm">
          <Switch checked={form.transfer_partial_receive} onCheckedChange={(v) => set({ transfer_partial_receive: v })} aria-label={t("inventory.settings.transfers.partialReceive", "Partial receipts")} />
          <span>
            {t("inventory.settings.transfers.partialReceive", "Partial receipts")}
            <span className={hintClass}>{t("inventory.settings.transfers.partialReceiveHint", "Receive what arrived and keep the rest in transit.")}</span>
          </span>
        </label>

        <label className="flex items-start gap-3 text-sm">
          <Switch checked={form.transfer_difference_review} onCheckedChange={(v) => set({ transfer_difference_review: v })} aria-label={t("inventory.settings.transfers.differenceReview", "Difference review")} />
          <span>
            {t("inventory.settings.transfers.differenceReview", "Difference review")}
            <span className={hintClass}>{t("inventory.settings.transfers.differenceReviewHint", "When a transfer closes with a difference, the sender settles it.")}</span>
          </span>
        </label>

        <div className="space-y-1.5">
          <Label>{t("inventory.settings.transfers.pricing", "Pricing")}</Label>
          <SegmentedControl
            value={form.transfer_pricing as "cost" | "cost_plus"}
            onChange={(v) => set({ transfer_pricing: v })}
            aria-label={t("inventory.settings.transfers.pricing", "Pricing")}
            options={[
              { value: "cost", label: t("inventory.settings.transfers.pricingCost", "At cost") },
              { value: "cost_plus", label: t("inventory.settings.transfers.pricingCostPlus", "Cost + markup") },
            ]}
          />
          <span className={hintClass}>{t("inventory.settings.transfers.pricingHint", "Stock always moves at cost. The markup only feeds the internal charges report.")}</span>
        </div>

        {costPlus ? (
          <div className="space-y-4">
            <div className="max-w-48 space-y-1.5">
              <Label>{t("inventory.settings.transfers.markup", "Markup")}</Label>
              <NumberField
                value={bpToPct(form.transfer_markup_bp)} onChange={(v) => set({ transfer_markup_bp: pctToBp(v ?? 0) })}
                min={0} max={500} step={1} decimals={2} suffix="%"
              />
            </div>
            {places.length ? (
              <div className="space-y-2">
                <Label>{t("inventory.settings.transfers.markupByLocation", "Markup per sending place")}</Label>
                {groupByKind(places.map((p) => ({ ...p, id: p.branch_id }))).map((g) => (
                  <div key={g.kind} className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">{({ factory: t("inventory.transfers.group.factories", "Factories"), warehouse: t("inventory.transfers.group.warehouses", "Warehouses"), branch: t("inventory.transfers.group.branches", "Branches") })[g.kind]}</p>
                <ul className="divide-y rounded-lg border">
                  {g.items.map((p) => {
                    const own = form.markups[p.branch_id] ?? null;
                    return (
                      <li key={p.branch_id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                        <span className="text-sm">{p.branch_name}</span>
                        <span className="w-44">
                          <NumberField
                            value={own == null ? null : bpToPct(own)}
                            onChange={(v) => set({ markups: { ...form.markups, [p.branch_id]: v == null ? null : pctToBp(v) } })}
                            allowEmpty emptyLabel={t("inventory.settings.transfers.markupFollowOrg", "Same as the organization")}
                            min={0} max={500} step={1} decimals={2} suffix="%"
                            aria-label={p.branch_name}
                          />
                        </span>
                      </li>
                    );
                  })}
                </ul>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="max-w-48 space-y-1.5">
          <Label>{t("inventory.settings.transfers.overdueHours", "Overdue after")}</Label>
          <NumberField
            value={form.transfer_overdue_hours} onChange={(v) => set({ transfer_overdue_hours: Math.round(v ?? 24) })}
            min={1} max={720} step={1} decimals={0} suffix={t("inventory.settings.transfers.hours", "hours")}
          />
        </div>

        <Button loading={busy} disabled={!dirty} onClick={() => void save()}>{t("common.save", "Save")}</Button>
      </CardContent>
    </Card>
  );
}
