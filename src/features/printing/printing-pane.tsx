/**
 * Settings › Printing: the business's rule for when a till prints kitchen
 * chits (owner, 2026-12-18). Automatically after the receipt, or only when
 * the Kitchen button is tapped. A branch may keep its own rule (branch
 * builder) and each till may change it for itself; this is the default.
 *
 * Saved with `org.settings.edit`; anyone who may only read the business's
 * settings sees it read-only.
 */
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";

import { ErrorState } from "@/components/app/empty-state";
import { Restricted } from "@/components/app/restricted";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { getGetOrgQueryKey, updateOrg, useGetOrg } from "@/data/api/generated/api";
import type { Org, UpdateOrgRequest } from "@/data/api/generated/models";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { invalidateBranches } from "@/features/branches/util";
import { PaneHeader } from "@/features/settings/pane-header";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { cn } from "@/lib/utils";

import { asKitchenChitPrint, KITCHEN_CHIT_PRINTS, kitchenChitPrintLabel, type KitchenChitPrint } from "./rule";

type Values = { kitchen_chit_print: KitchenChitPrint };

/** The org and its update as the backend now has them; the generated types lack the field until the next regen. */
type OrgWithRule = Org & { kitchen_chit_print?: string };
type UpdateWithRule = UpdateOrgRequest & { kitchen_chit_print?: KitchenChitPrint };
const update = (id: string, body: UpdateWithRule) => updateOrg(id, body);

export function PrintingPane() {
  const { t } = useTranslation();
  const authz = useAuthz();
  const canRead = authz.can(Cap.orgSettingsRead) || authz.can(Cap.orgSettingsEdit);
  const canEdit = authz.can(Cap.orgSettingsEdit);
  const orgId = useOrgId() ?? "";
  const queryClient = useQueryClient();

  const orgQ = useGetOrg(orgId, { query: { enabled: !!orgId && canRead } });
  const saved = asKitchenChitPrint((orgQ.data as OrgWithRule | undefined)?.kitchen_chit_print);

  const form = useForm<Values>({ values: { kitchen_chit_print: saved } });
  const value = form.watch("kitchen_chit_print");

  if (authz.ready && !canRead) {
    return (
      <Restricted
        title={t("settings.printing", "Printing")}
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
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  const submit = async (v: Values) => {
    try {
      const org = await update(orgId, { kitchen_chit_print: v.kitchen_chit_print });
      queryClient.setQueryData(getGetOrgQueryKey(orgId), org);
      // Branches that follow the business now resolve to the new rule.
      void invalidateBranches();
      toast.success(t("printing.saved", "Saved"));
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
      <PaneHeader
        title={t("printing.title", "Printing")}
        description={t("printing.levelsNote", "A branch can set its own rule in its branch builder, and each till can change it in its own settings.")}
      />

      {!canEdit ? (
        <p className="rounded-xl bg-secondary/60 p-3 text-sm text-muted-foreground">
          {t("printing.readOnly", "Only the owner can change this.")}
        </p>
      ) : null}

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="space-y-2">
            <Label id="kitchen-chit-print-label">{t("printing.kitchenChits", "Kitchen chits")}</Label>
            <p className="text-xs text-muted-foreground">
              {t(
                "printing.kitchenChitsHelp",
                "After Charge the till prints the receipt, then a chit for each kitchen item on its section's printer. The Kitchen button still prints a copy.",
              )}
            </p>
            <div role="radiogroup" aria-labelledby="kitchen-chit-print-label" className="grid gap-2">
              {KITCHEN_CHIT_PRINTS.map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={value === v}
                  disabled={!canEdit}
                  onClick={() => form.setValue("kitchen_chit_print", v, { shouldDirty: true })}
                  className={cn(
                    "rounded-lg border p-3 text-start text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60",
                    value === v ? "border-primary bg-primary/5" : "hover:bg-accent",
                  )}
                >
                  {kitchenChitPrintLabel(t, v)}
                </button>
              ))}
            </div>
          </div>
          {canEdit ? (
            <div className="flex justify-end">
              <Button type="submit" loading={form.formState.isSubmitting} disabled={!form.formState.isDirty}>
                {t("common.save", "Save")}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </form>
  );
}
