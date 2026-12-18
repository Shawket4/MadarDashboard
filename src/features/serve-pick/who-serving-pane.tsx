/**
 * Settings › Who's serving: the organisation's rule for when a till asks
 * "Who's serving?" (owner, 2026-12-09). Off, At Charge or At handover; every
 * branch follows it unless it keeps its own rule, which is set on the branch
 * (Branches) and listed here so the owner sees where this one does not apply.
 *
 * The owner saves it (`org.settings.edit`); anyone who may read the
 * organisation's settings sees it read-only.
 */
import { useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ErrorState } from "@/components/app/empty-state";
import { Link } from "@/components/app/link";
import { Restricted } from "@/components/app/restricted";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { getGetOrgQueryKey, updateOrg, useGetOrg, useListBranches } from "@/data/api/generated/api";
import type { ServePick } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { keepScope } from "@/data/scope/list-search";
import { invalidateBranches } from "@/features/branches/util";
import { ChannelPricesCard } from "@/features/settings/channel-prices-card";
import { PaneHeader } from "@/features/settings/pane-header";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { usePop, useShake } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { SERVE_PICKS, servePickHint, servePickLabel } from "./util";
import { OverflowText } from "@/components/ui/overflow-text";

const schema = z.object({ serve_pick: z.enum(["off", "at_charge", "at_handover"]) });
type Values = z.infer<typeof schema>;

export function WhoServingPane() {
  const { t } = useTranslation();
  const authz = useAuthz();
  const canRead = authz.can(Cap.orgSettingsRead) || authz.can(Cap.orgSettingsEdit);
  const canEdit = authz.can(Cap.orgSettingsEdit);
  const orgId = useOrgId() ?? "";
  const queryClient = useQueryClient();

  // The same reads as `useCurrentOrg()` and the Branches page, so both share their cache.
  const orgQ = useGetOrg(orgId, { query: { enabled: !!orgId && canRead } });
  const branchesQ = useListBranches({ org_id: orgId }, { query: { enabled: !!orgId && canRead } });
  const saved: ServePick = orgQ.data?.serve_pick ?? "off";

  const form = useForm<Values>({ resolver: zodResolver(schema), values: { serve_pick: saved } });
  const value = form.watch("serve_pick");

  // Branches with a rule of their own, in the list's order. Warehouses never sell.
  const overrides = useMemo(
    () => (branchesQ.data ?? []).filter((b) => b.kind !== "warehouse" && b.serve_pick != null),
    [branchesQ.data],
  );

  const saveRef = useRef<HTMLButtonElement>(null);
  const [saves, setSaves] = useState(0);
  const [refused, setRefused] = useState(0);
  usePop(saveRef, saves);
  useShake(saveRef, refused);

  if (authz.ready && !canRead) {
    return (
      <Restricted
        title={t("settings.whoServing", "Who's serving")}
        who={t("servePick.noAccess", "Your account can't see this setting. The owner can give you access.")}
      />
    );
  }

  if (orgQ.isError) {
    return (
      <ErrorState
        title={t("servePick.loadError", "Couldn't load this setting")}
        message={getErrorMessage(orgQ.error)}
        onRetry={() => void orgQ.refetch()}
        retrying={orgQ.isFetching}
      />
    );
  }

  if (!orgQ.data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }

  const submit = async (v: Values) => {
    try {
      const org = await updateOrg(orgId, { serve_pick: v.serve_pick });
      queryClient.setQueryData(getGetOrgQueryKey(orgId), org);
      // Every branch that follows the business now resolves to the new rule.
      void invalidateBranches();
      setSaves((n) => n + 1);
      toast.success(t("servePick.saved", "Who's serving saved"));
    } catch (e) {
      setRefused((n) => n + 1);
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
      <PaneHeader
        title={t("settings.whoServing", "Who's serving")}
        description={t(
          "servePick.paneDesc",
          "When a till asks who served a sale, so the sale is credited to them. Every branch follows this unless it has its own rule.",
        )}
      />

      {!canEdit ? (
        <p className="rounded-xl bg-secondary/60 p-3 text-sm text-muted-foreground">
          {t("servePick.readOnly", "You can see this setting, but only an owner or admin can change it.")}
        </p>
      ) : null}

      <Card>
        <CardContent className="space-y-4 p-5">
          <ServePickChoice value={value} onChange={(v) => form.setValue("serve_pick", v, { shouldDirty: true })} disabled={!canEdit} />
          {canEdit ? (
            <div className="flex justify-end">
              <Button ref={saveRef} type="submit" loading={form.formState.isSubmitting} disabled={!form.formState.isDirty}>
                {t("common.save", "Save")}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {overrides.length > 0 ? (
        <section aria-labelledby="serve-pick-overrides" className="space-y-2">
          <h3 id="serve-pick-overrides" className="text-sm font-bold">
            {t("servePick.overrides", "Branches with their own rule")}
          </h3>
          <ul className="divide-y divide-border rounded-xl border">
            {overrides.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <OverflowText className="min-w-0 font-medium">{b.name}</OverflowText>
                <span className="shrink-0 text-muted-foreground">{servePickLabel(t, b.serve_pick!)}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            <Link to="/branches" search={keepScope} className="underline underline-offset-2 hover:text-foreground">
              {t("servePick.overridesHint", "Change a branch's own rule in Branches.")}
            </Link>
          </p>
        </section>
      ) : null}
      <ChannelPricesCard orgId={orgId} org={orgQ.data} canEdit={canEdit} />
    </form>
  );
}

/** The three rules as one radio group, each with its line (the house pattern, as Dawam's cover pay). */
function ServePickChoice({
  value,
  onChange,
  disabled,
}: {
  value: ServePick;
  onChange: (v: ServePick) => void;
  disabled: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2">
      <Label id="serve-pick-label">{t("servePick.when", "When the till asks")}</Label>
      <div role="radiogroup" aria-labelledby="serve-pick-label" className="grid gap-2">
        {SERVE_PICKS.map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            disabled={disabled}
            onClick={() => onChange(v)}
            className={cn(
              "rounded-lg border p-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60",
              value === v ? "border-primary bg-primary/5" : "hover:bg-accent",
            )}
          >
            <span className="block text-sm font-medium">{servePickLabel(t, v)}</span>
            <span className="block text-xs text-muted-foreground">{servePickHint(t, v)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
