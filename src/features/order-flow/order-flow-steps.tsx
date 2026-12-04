import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";

import { StatusPill } from "@/components/app/status-pill";
import { Card, CardContent } from "@/components/ui/card";
import { useOrderFlowOrderSteps } from "@/data/api/generated/api";
import type { FlowUnitSteps } from "@/data/api/generated/models";
import { fmtDateTimeFull } from "@/lib/format";
import { cn } from "@/lib/utils";
import { flowActionLabel, flowSourceLabel, flowStepLabel, flowTone, flowUnitTitle } from "./labels";

/**
 * The order flow of one sale, on its detail: each unit (the sale itself, or
 * every fired round of its bill) with its step, and the history of what moved
 * it: when, who tapped, from where. Nothing when the sale never entered the
 * flow (the branch's switch was off). Read-only; the fold is the server's.
 */
export function OrderFlowSteps({ orderId, enabled }: { orderId: string; enabled: boolean }) {
  const { t } = useTranslation();
  const { data } = useOrderFlowOrderSteps(orderId, { query: { enabled: enabled && !!orderId } });
  const units = data?.units ?? [];
  if (units.length === 0) return null;
  return (
    <Card className="py-0 shadow-none" data-slot="order-flow-steps">
      <CardContent className="space-y-4 p-4">
        <p className="text-sm font-semibold">{t("orderFlow.steps.title", "Order flow")}</p>
        {units.map((u) => (
          <UnitSteps key={u.unit.id} steps={u} many={units.length > 1} />
        ))}
      </CardContent>
    </Card>
  );
}

function UnitSteps({ steps, many }: { steps: FlowUnitSteps; many: boolean }) {
  const { t } = useTranslation();
  const { unit, history } = steps;
  // The start is not an event: it is the payment, the fire or the acceptance.
  const started =
    unit.kind === "round"
      ? t("orderFlow.steps.fired", "Fired")
      : unit.kind === "online"
        ? t("orderFlow.steps.accepted", "Accepted")
        : t("orderFlow.steps.paid", "Paid");
  const lines: { key: string; label: string; at: string; by?: string | null; muted?: boolean }[] = [
    { key: "start", label: started, at: unit.started_at },
    ...history.map((h) => ({
      key: h.id,
      label: flowActionLabel(t, h.action),
      at: h.at,
      by: [h.by_name, flowSourceLabel(t, h.source)].filter(Boolean).join(" · "),
      // Kept in the record, changed nothing (a second tap, a close that found nothing open).
      muted: !h.applied,
    })),
    // An online order has no events: its own step times are the history.
    ...(history.length === 0 && unit.ready_at ? [{ key: "ready", label: flowActionLabel(t, "ready"), at: unit.ready_at }] : []),
    ...(history.length === 0 && unit.done_at
      ? [{ key: "done", label: flowStepLabel(t, unit), at: unit.done_at, by: unit.done_by_name }]
      : []),
  ];
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        {many ? <span className="text-sm font-medium">{flowUnitTitle(t, unit)}</span> : <span />}
        <StatusPill tone={flowTone(unit)} size="sm">
          {flowStepLabel(t, unit)}
          {unit.late ? ` · ${t("orderFlow.late", "Late")}` : ""}
        </StatusPill>
      </div>
      {lines.map((line, i) => {
        const isLast = i === lines.length - 1;
        return (
          <div key={line.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                  line.muted ? "border-muted bg-background" : "border-primary bg-primary text-primary-foreground",
                )}
              >
                {line.muted ? null : <Check className="size-3" />}
              </span>
              {!isLast ? <span className="min-h-4 w-0.5 flex-1 bg-muted" /> : null}
            </div>
            <div className={cn("pb-3", isLast && "pb-0")}>
              <p className={cn("text-sm", line.muted ? "text-muted-foreground" : "font-medium")}>
                {line.label}
                {line.muted ? ` (${t("orderFlow.steps.noEffect", "no effect")})` : ""}
              </p>
              <p className="text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">{fmtDateTimeFull(line.at)}</span>
                {line.by ? <span dir="auto">{` · ${line.by}`}</span> : null}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
