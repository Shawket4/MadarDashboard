import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { CalendarRange, Timer } from "lucide-react";

import { DataTable } from "@/components/app/data-table";
import { EmptyState } from "@/components/app/empty-state";
import { LedgerStrip, type LedgerItem } from "@/components/app/ledger-strip";
import { Page, PageHeader } from "@/components/app/page";
import { Restricted } from "@/components/app/restricted";
import { useOrderFlowSpeedReport } from "@/data/api/generated/api";
import type { FlowSpeedFigures } from "@/data/api/generated/models";
import { useAuthz } from "@/data/authz/use-authz";
import { useScope } from "@/data/scope/use-scope";
import { Cap } from "@/generated/capabilities";
import { fmtNumber } from "@/lib/format";
import { flowDuration, flowKindLabel } from "./labels";
import { orderFlowSpeedParams } from "./queries";

/** One row of a breakdown: a branch, an hour, a person or a kind. */
interface Row {
  key: string;
  label: string;
  figures: FlowSpeedFigures;
}

/**
 * The order flow's speed report: how long orders take from paid to handed
 * over, by branch, hour, person and kind, and how many ran late or were closed
 * at till close. Every figure is the server's (madar-shared's `speed::report`);
 * this page only lays them out.
 */
export function OrderFlowSpeedReportPage() {
  const { t } = useTranslation();
  const { branchId, from, to } = useScope();
  const authz = useAuthz();
  const canSee = authz.can(Cap.reportsRead);
  const params = orderFlowSpeedParams(branchId, from, to);
  const q = useOrderFlowSpeedReport(params ?? { from: "", to: "" }, { query: { enabled: canSee && !!params } });
  const report = q.data;

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      { id: "label", header: "", cell: ({ row }) => <span className="font-medium" dir="auto">{row.original.label}</span> },
      { id: "handed", header: t("orderFlow.speed.handedOver", "Handed over"), cell: ({ row }) => fmtNumber(row.original.figures.handed_over) },
      { id: "avg", header: t("orderFlow.speed.avg", "Average"), cell: ({ row }) => flowDuration(t, row.original.figures.avg_seconds) },
      { id: "median", header: t("orderFlow.speed.median", "Median"), cell: ({ row }) => flowDuration(t, row.original.figures.median_seconds) },
      { id: "p90", header: t("orderFlow.speed.p90", "9 in 10 within"), cell: ({ row }) => flowDuration(t, row.original.figures.p90_seconds) },
      { id: "late", header: t("orderFlow.speed.late", "Late"), cell: ({ row }) => fmtNumber(row.original.figures.late) },
      { id: "closed", header: t("orderFlow.speed.closed", "Closed at till close"), cell: ({ row }) => fmtNumber(row.original.figures.closed_at_till_close) },
    ],
    [t],
  );

  const title = t("orderFlow.speed.title", "Order speed");
  if (authz.ready && !canSee) {
    return <Restricted title={title} who={t("reports.noAccess", "Your account can't open this report. The owner can give you access.")} />;
  }

  const total = report?.total;
  const strip: LedgerItem[] = [
    { key: "handed", label: t("orderFlow.speed.handedOver", "Handed over"), value: total?.handed_over ?? 0, formatType: "number", loading: q.isLoading },
    { key: "avg", label: t("orderFlow.speed.avg", "Average"), value: <span>{flowDuration(t, total?.avg_seconds)}</span>, loading: q.isLoading },
    { key: "median", label: t("orderFlow.speed.median", "Median"), value: <span>{flowDuration(t, total?.median_seconds)}</span>, loading: q.isLoading },
    { key: "late", label: t("orderFlow.speed.late", "Late"), value: total?.late ?? 0, formatType: "number", loading: q.isLoading },
    { key: "closed", label: t("orderFlow.speed.closed", "Closed at till close"), value: total?.closed_at_till_close ?? 0, formatType: "number", loading: q.isLoading },
  ];
  const unnamed = t("orderFlow.speed.nobody", "Nobody named");
  const sections: { key: string; title: string; rows: Row[] }[] = [
    {
      key: "branch",
      title: t("orderFlow.speed.byBranch", "By branch"),
      rows: (report?.by_branch ?? []).map((g) => ({ key: g.key ?? "none", label: g.name ?? g.key ?? unnamed, figures: g.figures })),
    },
    {
      key: "person",
      title: t("orderFlow.speed.byPerson", "By person"),
      rows: (report?.by_person ?? []).map((g) => ({ key: g.key ?? "none", label: g.name ?? unnamed, figures: g.figures })),
    },
    {
      key: "hour",
      title: t("orderFlow.speed.byHour", "By hour"),
      rows: (report?.by_hour ?? []).map((g) => ({ key: String(g.hour), label: `${String(g.hour).padStart(2, "0")}:00`, figures: g.figures })),
    },
    {
      key: "kind",
      title: t("orderFlow.speed.byKind", "By type"),
      rows: (report?.by_kind ?? []).map((g) => ({ key: g.kind, label: flowKindLabel(t, g.kind), figures: g.figures })),
    },
  ];
  const nothing = !!report && total?.handed_over === 0 && total.closed_at_till_close === 0 && total.open === 0;

  return (
    <Page>
      <PageHeader
        title={title}
        subtitle={
          <span className="inline-flex items-center gap-1.5">
            <CalendarRange aria-hidden className="size-3.5" />
            {t("orderFlow.speed.subtitle", "From paid to handed over. Voided and fully refunded orders are left out.")}
          </span>
        }
      />
      {nothing ? (
        <EmptyState
          icon={Timer}
          title={t("orderFlow.speed.empty", "No tracked orders in this period")}
          description={t("orderFlow.speed.emptyHint", "Orders are timed at branches where order tracking is on.")}
        />
      ) : (
        <div className="space-y-6">
          <LedgerStrip items={strip} />
          {sections.map((s) => (
            <section key={s.key} className="space-y-2">
              <h2 className="text-sm font-semibold">{s.title}</h2>
              <DataTable
                columns={columns}
                data={s.rows}
                loading={q.isLoading}
                error={q.error}
                onRetry={() => void q.refetch()}
                getRowId={(r) => r.key}
                pageSize={50}
                hideViewOptions
                emptyState={<EmptyState title={t("orderFlow.speed.emptySection", "Nothing here in this period")} />}
              />
            </section>
          ))}
        </div>
      )}
    </Page>
  );
}
