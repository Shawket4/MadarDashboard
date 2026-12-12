import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Gauge } from "lucide-react";

import {
  deleteBranchDoseStops,
  getListBranchDoseStopsQueryKey,
  putBranchDoseStops,
  useListBranchDoseStops,
} from "@/data/api/generated/api";
import type { BranchDoseStops } from "@/data/api/generated/models";
import { EmptyState, ErrorState } from "@/components/app/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/data/api/errors";
import { useCan } from "@/data/authz/use-authz";
import { Cap } from "@/generated/capabilities";

import { DoseBadge } from "../groups/dose-badge";
import { StopsOverride, useSourceLabel } from "../groups/dose-stops-editor";

/** The branch's dose groups (every one of the organisation's), each with what its dials show here. */
export const useBranchDoseStops = (branchId: string | null | undefined) =>
  useListBranchDoseStops({ branch_id: branchId ?? "" }, { query: { enabled: !!branchId } });

/**
 * Pricing & availability › Named stops: a branch's own named stops on each
 * dose dial, over the organisation's (`/branch-dose-stops`). A drink with a
 * list of its own keeps it here too, and the card says how many do. Each
 * group saves on its own; the answer is the branch's whole list again.
 */
export function BranchDoseStopsPanel({ branchId }: { branchId: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const sourceLabel = useSourceLabel();
  const canEdit = useCan(Cap.menuItemsEdit);
  const q = useBranchDoseStops(branchId);
  const take = (fresh: BranchDoseStops[]) => qc.setQueryData(getListBranchDoseStopsQueryKey({ branch_id: branchId }), fresh);

  if (q.isLoading) return <Skeleton className="h-48 w-full rounded-2xl" />;
  if (q.isError) {
    return (
      <ErrorState
        title={t("menu.pricing.loadError", "Couldn't load items")}
        message={getErrorMessage(q.error)}
        onRetry={() => void q.refetch()}
        retrying={q.isFetching}
      />
    );
  }
  const groups = q.data ?? [];
  if (groups.length === 0) return <EmptyState icon={Gauge} title={t("menu.dose.stops.none", "No named stops")} />;

  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <section key={g.group_id} aria-label={g.group_name} className="space-y-3 rounded-lg border p-3 sm:p-4" data-branch-dose={g.group_id}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">{g.group_name}</span>
            <DoseBadge rule={g.rule} />
          </div>
          <StopsOverride
            rule={g.rule}
            stops={g.stops}
            own={g.stops_source === "branch"}
            sourceLabel={sourceLabel(g.stops_source, g.stops.length === 0)}
            help={t("menu.dose.stops.branchHelp", "What this branch's dials show for drinks without their own stops.")}
            ownLabel={t("menu.dose.stops.ownBranch", "Give this branch its own stops")}
            note={
              g.drinks_with_own > 0
                ? t("menu.dose.stops.drinksWithOwn", {
                    count: g.drinks_with_own,
                    defaultValue_one: "{{count}} drink keeps its own stops, at this branch too.",
                    defaultValue_other: "{{count}} drinks keep their own stops, at this branch too.",
                  })
                : undefined
            }
            onSave={async (stops) => take(await putBranchDoseStops(branchId, g.group_id, { stops }))}
            onReset={async () => take(await deleteBranchDoseStops(branchId, g.group_id))}
            readOnly={!canEdit}
          />
        </section>
      ))}
    </div>
  );
}
