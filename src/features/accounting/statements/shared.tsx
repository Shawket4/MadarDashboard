import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Check, TriangleAlert } from "lucide-react";

import { useScope } from "@/data/scope/use-scope";
import { useOrgId } from "@/hooks/use-org-id";
import { PostedThrough, useAccountingSettings } from "../parts";

/** What every statement tab starts from: the org, the header's branch, whether the books are set up. */
export function useStatementBase() {
  const orgId = useOrgId() ?? "";
  const { branchId } = useScope();
  const settings = useAccountingSettings();
  return { orgId, branchId, settings, ready: !!orgId && settings.data?.set_up === true };
}

/** "Consolidated" when no branch is picked in the header, then "Books posted through …". */
export function StatementNote({ branchId, postedThrough }: { branchId: string | null; postedThrough?: string | null }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {branchId ? null : <p className="text-sm text-muted-foreground">{t("accounting.common.consolidated", "Consolidated")} · {t("accounting.common.allBranches", "All branches")}</p>}
      <PostedThrough date={postedThrough} />
    </div>
  );
}

/** A quiet "Balanced" tick, or the one thing worth a second look: the figures disagree. */
export function BalancedCheck({ balanced, testId }: { balanced: boolean; testId: string }) {
  const { t } = useTranslation();
  return balanced ? (
    <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground" data-testid={testId}>
      <Check className="size-4" aria-hidden />{t("accounting.statements.balanced", "Balanced")}
    </p>
  ) : (
    <p className="inline-flex items-center gap-1.5 text-sm font-medium text-destructive" role="alert" data-testid={testId}>
      <TriangleAlert className="size-4" aria-hidden />{t("accounting.statements.notBalanced", "The figures do not balance. Tell Madar support.")}
    </p>
  );
}

export const Th = ({ children, end }: { children?: ReactNode; end?: boolean }) => (
  <th className={`p-2 font-normal ${end ? "text-end" : "text-start"}`}>{children}</th>
);
