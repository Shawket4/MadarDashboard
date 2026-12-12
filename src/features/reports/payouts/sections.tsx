// Reports › Pay-outs: the cards under the tiles. The trend (Recharts stays in
// this file: a chart's ResponsiveContainer sits inside its ChartCard here, as
// scripts/motion-check.mjs asks), where the drawers' cash went, stock
// purchases by item, and the branch and teller splits.
import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnDef } from "@tanstack/react-table";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { CHART_AXIS_TICK, ChartCard } from "@/components/app/chart-card";
import { ChartTooltipContent } from "@/components/app/chart-tooltip";
import type { DataTableColumnMeta } from "@/components/app/data-table";
import { SegmentedControl } from "@/components/app/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import type { PayoutItemTotal, PayoutsReport } from "@/data/api/generated/models";
import { fmtMoney, fmtMoneyCompact, fmtMoneySigned, fmtNumber } from "@/lib/format";
import { Stagger, useChartMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { payoutTypeColor, payoutTypeLabel } from "@/features/tills/payout-types";
import { CHART_GRID, ChartBody, ChartFrame, MAX_BAR_SIZE, TableCard, type ChartState } from "../operations/report-kit";
import {
  cashFlowLines,
  figuresByType,
  fmtPeriodStart,
  periodStarts,
  trendRows,
  typesPresent,
  type Granularity,
  type SplitRow,
} from "./lib";

// ── The trend ────────────────────────────────────────────────────────────────

interface TooltipItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
}

/** The period's types that had anything, not a row of zeros. */
function TrendTooltip({ active, payload, label, granularity }: { active?: boolean; payload?: TooltipItem[]; label?: unknown; granularity: Granularity }) {
  return (
    <ChartTooltipContent
      active={active}
      payload={payload?.filter((p) => Number(p.value) !== 0)}
      label={label == null ? undefined : fmtPeriodStart(String(label), granularity)}
      formatter={(v) => fmtMoney(v)}
    />
  );
}

/** Swatch, name and the period's total for each type: colour is never the only sign. */
function TypeLegend({ types, totals }: { types: string[]; totals: Map<string, { amount: number }> }) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 pb-1" aria-label={t("reports.payouts.legend", "Types")}>
      {types.map((k) => (
        <li key={k} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: payoutTypeColor(k) }} />
          <span>{payoutTypeLabel(t, k)}</span>
          <span className="font-medium tabular text-foreground">{fmtMoney(totals.get(k)?.amount ?? 0)}</span>
        </li>
      ))}
    </ul>
  );
}

export function TrendCard({
  report,
  state,
  granularity,
  onGranularityChange,
  from,
  to,
}: {
  report: PayoutsReport | undefined;
  state: Omit<ChartState, "empty">;
  granularity: Granularity;
  onGranularityChange: (g: Granularity) => void;
  from: string;
  to: string;
}) {
  const { t } = useTranslation();
  const chartMotion = useChartMotion();
  const types = useMemo(() => typesPresent(report?.totals ?? []), [report]);
  const totals = useMemo(() => figuresByType(report?.totals ?? []), [report]);
  // The trend's own granularity (a kept answer from the last one may still be on screen).
  const shown = (report?.granularity as Granularity | undefined) ?? granularity;
  const rows = useMemo(
    () => trendRows(report?.trend ?? [], types, periodStarts(from, to, shown)),
    [report, types, from, to, shown],
  );

  return (
    <ChartCard
      title={t("reports.payouts.trend", "Pay-outs over time")}
      actions={
        <SegmentedControl<Granularity>
          value={granularity}
          onChange={onGranularityChange}
          prefetch="gran"
          aria-label={t("reports.payouts.groupBy", "Group by")}
          options={[
            { value: "day", label: t("reports.payouts.byDay", "Daily") },
            { value: "week", label: t("reports.payouts.byWeek", "Weekly") },
            { value: "month", label: t("reports.payouts.byMonth", "Monthly") },
          ]}
        />
      }
    >
      <ChartBody state={{ ...state, empty: types.length === 0 }} emptyTitle={t("reports.payouts.empty", "No pay-outs in this period")}>
        <div className="space-y-3">
          <ChartFrame>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
                {CHART_GRID}
                <XAxis
                  dataKey="period"
                  tick={CHART_AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={12}
                  tickFormatter={(p) => fmtPeriodStart(String(p), shown)}
                />
                <YAxis tick={CHART_AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={(v) => fmtMoneyCompact(Number(v))} width={64} />
                <Tooltip cursor={{ fill: "var(--muted)" }} content={<TrendTooltip granularity={shown} />} />
                {types.map((k) => (
                  // A 2px card-coloured edge parts the stacked segments.
                  <Bar
                    key={k}
                    dataKey={k}
                    name={payoutTypeLabel(t, k)}
                    stackId="payouts"
                    fill={payoutTypeColor(k)}
                    stroke="var(--card)"
                    strokeWidth={2}
                    maxBarSize={MAX_BAR_SIZE}
                    {...chartMotion}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
          <TypeLegend types={types} totals={totals} />
        </div>
      </ChartBody>
    </ChartCard>
  );
}

// ── Where the drawers' cash went ─────────────────────────────────────────────

function FlowLine({ label, value, sub, total, testId }: { label: ReactNode; value: string; sub?: boolean; total?: boolean; testId?: string }) {
  return (
    <div
      data-testid={testId}
      className={cn(
        "flex items-baseline justify-between gap-3 py-1.5",
        sub && "ps-4 text-xs text-muted-foreground",
        total && "mt-1 border-t pt-2.5 font-semibold",
        !sub && !total && "text-sm",
      )}
    >
      <dt className={cn(!sub && !total && "text-muted-foreground")}>{label}</dt>
      <dd>
        <bdi className="font-mono tabular-nums">{value}</bdi>
      </dd>
    </div>
  );
}

const minus = (n: number) => fmtMoney(-n);

export function CashFlowCard({ report, state }: { report: PayoutsReport | undefined; state: Omit<ChartState, "empty"> }) {
  const { t } = useTranslation();
  const lines = report ? cashFlowLines(report.cash_flow, report.totals) : null;
  return (
    <ChartCard
      title={t("reports.payouts.cashFlow", "Where the drawers' cash went")}
      description={t("reports.payouts.cashFlowHint", "From the cash taken at the counter to what was left in the drawers.")}
    >
      <ChartBody
        state={{ ...state, empty: !lines || lines.tills === 0 }}
        size="auto"
        emptyTitle={t("reports.payouts.noTills", "No tills opened in this period")}
        skeleton={<div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-7" />)}</div>}
      >
        {lines ? (
          <>
            <dl>
              <FlowLine testId="flow-cash-taken" label={t("reports.payouts.cashTaken", "Cash taken at the counter")} value={fmtMoney(lines.cashTaken)} />
              <FlowLine label={t("reports.payouts.payIns", "Pay-ins")} value={fmtMoneySigned(lines.payIns)} />
              <FlowLine testId="flow-costs" label={t("reports.payouts.costs", "Costs")} value={minus(lines.costsTotal)} />
              {lines.costs.map((c) => (
                <FlowLine key={c.key} sub label={payoutTypeLabel(t, c.key)} value={fmtMoney(c.amount)} />
              ))}
              <FlowLine label={t("reports.payouts.ownerWithdrawals", "Owner withdrawals")} value={minus(lines.ownerWithdrawals)} />
              <FlowLine label={t("reports.payouts.bankDeposits", "Bank deposits")} value={minus(lines.bankDeposits)} />
              <FlowLine label={t("reports.payouts.safeDrops", "Safe drops")} value={minus(lines.safeDrops)} />
              <FlowLine label={t("reports.payouts.adjustments", "Adjustments")} value={fmtMoneySigned(lines.adjustments)} />
              <FlowLine testId="flow-left" total label={t("reports.payouts.leftInDrawers", "Left in the drawers")} value={fmtMoney(lines.leftInDrawers)} />
            </dl>
            <p className="pt-3 text-xs text-muted-foreground">
              {t("reports.payouts.cashFlowNote", {
                count: lines.tills,
                defaultValue: "Across {{count}} tills. Opening floats are left out: a float carried from one drawer to the next would count once per till.",
              })}
            </p>
          </>
        ) : null}
      </ChartBody>
    </ChartCard>
  );
}

// ── Stock purchases by item ──────────────────────────────────────────────────

export function StockItemsCard({ items, state }: { items: PayoutItemTotal[]; state: Omit<ChartState, "empty"> }) {
  const { t } = useTranslation();
  const shown = items.filter((i) => i.amount !== 0 || i.count > 0);
  return (
    <ChartCard
      title={t("reports.payouts.stockItems", "Stock purchases by item")}
      description={t("reports.payouts.stockItemsHint", "A label only: nothing here was added to stock.")}
    >
      <ChartBody
        state={{ ...state, empty: shown.length === 0 }}
        size="auto"
        emptyTitle={t("reports.payouts.noStockPurchases", "No stock purchases in this period")}
        skeleton={<div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-9" />)}</div>}
      >
        <Stagger asChild>
          <ul className="divide-y">
            {shown.map((it) => (
              <li key={it.item_id ?? "none"} data-testid="stock-item" className="flex items-center gap-3 py-2.5">
                <span className={cn("min-w-0 flex-1 truncate text-sm font-medium", !it.item_id && "text-muted-foreground")}>
                  {it.item_id ? (it.item_name ?? "—") : t("tills.payoutItemNone", "Not named")}
                </span>
                <span className="text-xs text-muted-foreground tabular">
                  {t("reports.payouts.countShort", { count: it.count, defaultValue: "{{count}} pay-outs" })}
                </span>
                <span className="min-w-24 text-end font-mono text-sm font-semibold tabular">{fmtMoney(it.amount)}</span>
              </li>
            ))}
          </ul>
        </Stagger>
      </ChartBody>
    </ChartCard>
  );
}

// ── By branch, by teller ─────────────────────────────────────────────────────

/**
 * One row per branch (or per person who recorded the pay-outs), the period's
 * types side by side and their total: the same figures as the tiles, split.
 */
export function SplitCard({
  title,
  nameLabel,
  rows,
  types,
  loading,
  error,
  onRetry,
}: {
  title: string;
  nameLabel: string;
  rows: SplitRow[];
  types: string[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const columns = useMemo<ColumnDef<SplitRow>[]>(() => {
    const total = t("reports.payouts.total", "Total");
    return [
      { accessorKey: "name", header: nameLabel, meta: { label: nameLabel, phone: "title" } satisfies DataTableColumnMeta },
      ...types.map<ColumnDef<SplitRow>>((k) => {
        const label = payoutTypeLabel(t, k);
        return {
          id: k,
          accessorFn: (r) => r.amounts[k] ?? 0,
          header: label,
          meta: { label, numeric: true } satisfies DataTableColumnMeta,
          cell: ({ row }) => fmtMoney(row.original.amounts[k] ?? 0),
        };
      }),
      {
        accessorKey: "total",
        header: total,
        meta: { label: total, numeric: true } satisfies DataTableColumnMeta,
        cell: ({ row }) => <span className="font-semibold">{fmtMoney(row.original.total)}</span>,
      },
      {
        accessorKey: "count",
        header: t("reports.payouts.countCol", "Pay-outs"),
        meta: { label: t("reports.payouts.countCol", "Pay-outs"), numeric: true } satisfies DataTableColumnMeta,
        cell: ({ row }) => fmtNumber(row.original.count),
      },
    ];
  }, [t, types, nameLabel]);

  return (
    <TableCard
      title={title}
      columns={columns}
      data={rows}
      loading={loading}
      error={error}
      onRetry={onRetry}
      getRowId={(r) => r.id}
      emptyTitle={t("reports.payouts.empty", "No pay-outs in this period")}
    />
  );
}
