/**
 * Settings › Tills: the business's rule for what a till shows when a teller
 * closes it (Release D, A1). Show (today) or Hide ("Till closed" and the
 * teller's own count only). Below the choice, a read-only table of who ends up
 * with what: the business, each branch, and the people who keep their own.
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
import { getGetOrgQueryKey, updateOrg, useGetOrg, useListBranches, useListUsers } from "@/data/api/generated/api";
import { getErrorMessage } from "@/data/api/errors";
import { useAuthz } from "@/data/authz/use-authz";
import { invalidateBranches } from "@/features/branches/util";
import { PaneHeader } from "@/features/settings/pane-header";
import { Cap } from "@/generated/capabilities";
import { useOrgId } from "@/hooks/use-org-id";
import { cn } from "@/lib/utils";

import {
  asTillCloseReport, ownTillCloseReport, TILL_CLOSE_REPORTS, tillCloseLabel, tillCloseOutcome, tillCloseRuleWord,
  tillCloseVersionNote, type TillCloseReport,
} from "./rule";

type Values = { till_close_report: TillCloseReport };

export function TillsPane() {
  const { t } = useTranslation();
  const authz = useAuthz();
  const canRead = authz.can(Cap.orgSettingsRead) || authz.can(Cap.orgSettingsEdit);
  const canEdit = authz.can(Cap.orgSettingsEdit);
  const orgId = useOrgId() ?? "";
  const queryClient = useQueryClient();

  const orgQ = useGetOrg(orgId, { query: { enabled: !!orgId && canRead } });
  const branchesQ = useListBranches({ org_id: orgId }, { query: { enabled: !!orgId && canRead } });
  const usersQ = useListUsers({ org_id: orgId || undefined }, { query: { enabled: !!orgId && canRead } });
  const saved = asTillCloseReport(orgQ.data?.till_close_report);

  const form = useForm<Values>({ values: { till_close_report: saved } });
  const value = form.watch("till_close_report");

  if (authz.ready && !canRead) {
    return (
      <Restricted
        title={t("tillClose.nav", "Tills")}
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
      // Only this field: the rest of the business is not this pane's to touch.
      const org = await updateOrg(orgId, { till_close_report: v.till_close_report });
      queryClient.setQueryData(getGetOrgQueryKey(orgId), org);
      // Branches that follow the business now resolve to the new rule.
      void invalidateBranches();
      toast.success(t("tillClose.saved", "Saved."));
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  // The table reads the form's live choice for the business row and for every
  // level that follows it, so it answers "what happens if I save this".
  // Selling branches only: a warehouse or a factory has no till (Release D:
  // the factory is its own kind), so only `kind === "branch"` is listed.
  const branches = (branchesQ.data ?? []).filter((b) => b.kind === "branch");
  const peopleWithOwn = (usersQ.data ?? []).filter((u) => ownTillCloseReport(u.till_close_report) != null);
  const branchName = (id: string | null | undefined) => branches.find((b) => b.id === id)?.name;

  return (
    <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
      <PaneHeader
        title={t("tillClose.nav", "Tills")}
        description={t("tillClose.navDesc", "What a till shows when it is closed.")}
      />

      {!canEdit ? (
        <p className="rounded-xl bg-secondary/60 p-3 text-sm text-muted-foreground">
          {t("tillClose.readOnly", "Only the owner can change this.")}
        </p>
      ) : null}

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="space-y-2">
            <Label id="till-close-report-label">
              {t("tillClose.title", "Till report after close")} · {t("tillClose.business", "The business")}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t("tillClose.paneDesc", "What a till shows the moment the teller closes it. The full report always stays here, in Tills.")}
            </p>
            <div role="radiogroup" aria-labelledby="till-close-report-label" className="grid grid-cols-2 gap-2">
              {TILL_CLOSE_REPORTS.map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={value === v}
                  disabled={!canEdit}
                  onClick={() => form.setValue("till_close_report", v, { shouldDirty: true })}
                  className={cn(
                    "rounded-lg border p-3 text-start text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60",
                    value === v ? "border-primary bg-primary/5" : "hover:bg-accent",
                  )}
                >
                  {tillCloseLabel(t, v)}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{tillCloseVersionNote(t)}</p>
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

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm" data-testid="till-close-summary">
            <thead>
              <tr className="border-b text-start text-xs text-muted-foreground">
                <th className="p-3 text-start font-medium">{t("tillClose.who", "Who")}</th>
                <th className="p-3 text-start font-medium">{t("tillClose.setting", "Setting")}</th>
                <th className="p-3 text-start font-medium">{t("tillClose.afterClosing", "The till, after closing")}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className="p-3">{t("tillClose.businessRow", "Business · applies where nothing is set below")}</td>
                <td className="p-3">{tillCloseLabel(t, value)}</td>
                <td className="p-3">{tillCloseOutcome(t, value)}</td>
              </tr>

              <tr><th colSpan={3} className="bg-secondary/40 p-2 text-start text-xs font-medium text-muted-foreground">{t("tillClose.branches", "Branches")}</th></tr>
              {branches.map((b) => {
                const own = ownTillCloseReport(b.till_close_report);
                return (
                  <tr key={b.id} className="border-b">
                    <td className="p-3">{b.name}</td>
                    <td className="p-3">
                      {own
                        ? tillCloseLabel(t, own)
                        : t("tillClose.followBusiness", "Follow the business: {{rule}}", { rule: tillCloseRuleWord(t, value) })}
                    </td>
                    <td className="p-3">{tillCloseOutcome(t, own ?? value)}</td>
                  </tr>
                );
              })}

              <tr><th colSpan={3} className="bg-secondary/40 p-2 text-start text-xs font-medium text-muted-foreground">{t("tillClose.tellers", "Tellers · their own setting wins over the branch")}</th></tr>
              {peopleWithOwn.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-3 text-muted-foreground">
                    {t("tillClose.noTellers", "No one has their own setting. Set one on the person's card in Users.")}
                  </td>
                </tr>
              ) : (
                peopleWithOwn.map((u) => {
                  const own = asTillCloseReport(u.till_close_report);
                  const bn = branchName(u.branch_id);
                  return (
                    <tr key={u.id} className="border-b">
                      <td className="p-3">{bn ? `${u.name} · ${bn}` : u.name}</td>
                      <td className="p-3">{tillCloseLabel(t, own)}</td>
                      <td className="p-3">{tillCloseOutcome(t, own)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </form>
  );
}
