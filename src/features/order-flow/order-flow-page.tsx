import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { ClipboardList } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { Page, PageHeader } from "@/components/app/page";
import { Restricted } from "@/components/app/restricted";
import { StatusPill } from "@/components/app/status-pill";
import { useOrderFlowLive } from "@/data/api/generated/api";
import type { FlowUnit } from "@/data/api/generated/models";
import { useAuthz } from "@/data/authz/use-authz";
import { useScope } from "@/data/scope/use-scope";
import { Cap } from "@/generated/capabilities";
import { fmtTime } from "@/lib/format";
import { flowKindLabel, flowStepLabel, flowTone, flowUnitTitle, minutesBetween } from "./labels";
import { ORDER_FLOW_REFRESH_MS, orderFlowLiveParams } from "./queries";

/** Stable identity for "nothing waiting", so the memos below do not churn per render. */
const NO_UNITS: FlowUnit[] = [];

/**
 * Orders in progress at one branch: every paid order, fired round and accepted
 * online order not yet handed over, oldest first. Read-only: the till is where
 * an order is handed over. The list, each step and "late" are the server's;
 * the page asks again on a short beat because a wait grows with the clock.
 */
export function OrderFlowPage() {
  const { t } = useTranslation();
  const { branchId } = useScope();
  const authz = useAuthz();
  const canSee = authz.can(Cap.ordersRead);
  const q = useOrderFlowLive(orderFlowLiveParams(branchId ?? ""), {
    query: { enabled: canSee && !!branchId, refetchInterval: ORDER_FLOW_REFRESH_MS, refetchOnWindowFocus: true },
  });
  const units = q.data?.units ?? NO_UNITS;
  const now = q.data?.now;

  const columns = useMemo<ColumnDef<FlowUnit>[]>(
    () => [
      {
        id: "order",
        header: t("orderFlow.col.order", "Order"),
        cell: ({ row }) => <span className="font-medium">{flowUnitTitle(t, row.original)}</span>,
      },
      {
        id: "kind",
        header: t("orderFlow.col.kind", "Type"),
        cell: ({ row }) => <span className="text-muted-foreground">{flowKindLabel(t, row.original.kind)}</span>,
      },
      {
        id: "customer",
        header: t("orderFlow.col.customer", "Customer"),
        cell: ({ row }) => row.original.customer_name || "—",
      },
      {
        id: "step",
        header: t("orderFlow.col.step", "Step"),
        cell: ({ row }) => (
          <StatusPill tone={flowTone(row.original)} popOn={`${row.original.step}:${row.original.late}`}>
            {flowStepLabel(t, row.original)}
            {row.original.late ? ` · ${t("orderFlow.late", "Late")}` : ""}
          </StatusPill>
        ),
      },
      {
        id: "since",
        header: t("orderFlow.col.since", "Since"),
        cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{fmtTime(row.original.started_at)}</span>,
      },
      {
        id: "waiting",
        header: t("orderFlow.col.waiting", "Waiting"),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {t("orderFlow.minutes", {
              n: now ? minutesBetween(row.original.started_at, now) : 0,
              defaultValue: "{{n}} min",
            })}
          </span>
        ),
      },
    ],
    [t, now],
  );

  const title = t("orderFlow.title", "Orders in progress");
  if (authz.ready && !canSee) {
    return <Restricted title={title} who={t("orderFlow.noAccess", "Your account can't see orders. The owner can give you access.")} />;
  }

  const late = units.filter((u) => u.late).length;
  return (
    <Page>
      <PageHeader
        title={title}
        subtitle={
          q.data?.enabled
            ? t("orderFlow.subtitle", {
                waiting: units.length,
                late,
                minutes: q.data.late_after_minutes,
                defaultValue: "{{waiting}} waiting, {{late}} late (late after {{minutes}} min)",
              })
            : t("orderFlow.subtitleIdle", "Paid orders not handed over yet")
        }
      />
      {!branchId ? (
        <EmptyState icon={ClipboardList} title={t("orderFlow.pickBranch", "Select a branch in the top bar to see its orders in progress")} />
      ) : q.data && !q.data.enabled ? (
        <EmptyState
          icon={ClipboardList}
          title={t("orderFlow.off", "Order tracking is off at this branch")}
          description={t("orderFlow.offHint", "Turn it on in Branches: open the branch and switch on \"Track orders until they are handed over\".")}
        />
      ) : (
        <DataTable
          columns={columns}
          data={units}
          loading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
          getRowId={(u) => u.id}
          pageSize={50}
          hideViewOptions
          emptyState={
            <EmptyState
              icon={ClipboardList}
              title={t("orderFlow.empty", "Nothing waiting")}
              description={t("orderFlow.emptyHint", "Every paid order has been handed over.")}
            />
          }
        />
      )}
    </Page>
  );
}
