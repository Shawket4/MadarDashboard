/**
 * Settings › Delivery › Charge channel prices online (Release C.1, D7).
 *
 * One org-wide switch. ON: online orders and the public menu charge the price
 * set per channel (org-wide) on the Pricing page (a branch's own channel price
 * first, then the branch price, then the channel price, then the menu price).
 * OFF (default): channel-wide prices are not charged online. Tills are never
 * affected. Saved at once, and only this field is sent.
 *
 * Whoever holds `org.settings.edit` flips it; anyone who may only read the
 * business's settings sees it, disabled.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";

import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { getGetOrgQueryKey, updateOrg, useGetOrg } from "@/data/api/generated/api";
import type { Org, UpdateOrgRequest } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";

/** The org and its update with the D7 field; the generated types gain it at the next regeneration. */
type OrgWithPrices = Org & { charge_channel_prices?: boolean };
type UpdateWithPrices = UpdateOrgRequest & { charge_channel_prices?: boolean };
const update = (id: string, body: UpdateWithPrices) => updateOrg(id, body);

export function ChannelPricesCard({ orgId, org, canEdit }: { orgId: string; org: Org; canEdit: boolean }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const saved = (org as OrgWithPrices).charge_channel_prices === true;
  const [busy, setBusy] = useState(false);

  const flip = async (next: boolean) => {
    setBusy(true);
    try {
      const fresh = await update(orgId, { charge_channel_prices: next });
      queryClient.setQueryData(getGetOrgQueryKey(orgId), fresh);
      toast.success(t("settings.channelPrices.saved", "Saved"));
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0 space-y-1">
          <Label htmlFor="charge-channel-prices" className="text-sm font-bold">
            {t("settings.channelPrices.title", "Charge channel prices online")}
          </Label>
          <p className="text-xs text-muted-foreground">
            {t(
              "settings.channelPrices.description",
              "When on, online orders and your public menu charge the price you set for each channel on the Pricing page. A branch's own prices still come first (its price for that channel, then its in-store price). When off, those channel prices are not charged online. The till is never affected.",
            )}
          </p>
        </div>
        <Switch
          id="charge-channel-prices"
          checked={saved}
          disabled={!canEdit || busy}
          onCheckedChange={(v) => void flip(v)}
        />
      </CardContent>
    </Card>
  );
}

/** The card for the Delivery settings page: reads the org itself; nothing for a user who may not read org settings. */
export function ChannelPricesSection() {
  const authz = useAuthz();
  const canRead = authz.can(Cap.orgSettingsRead) || authz.can(Cap.orgSettingsEdit);
  const canEdit = authz.can(Cap.orgSettingsEdit);
  const orgId = useOrgId() ?? "";
  const orgQ = useGetOrg(orgId, { query: { enabled: !!orgId && canRead } });
  if (!canRead || !orgQ.data) return null;
  return <ChannelPricesCard orgId={orgId} org={orgQ.data} canEdit={canEdit} />;
}
