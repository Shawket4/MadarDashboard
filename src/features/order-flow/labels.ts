import type { TFunction } from "i18next";

import type { StatusTone } from "@/components/app/status-pill";
import type { FlowUnit } from "@/data/api/generated/models";

/**
 * How a unit of the order flow is worded. Presentation only: its step, whether
 * it is late and its times are the server's (madar-shared's `madar-flow`).
 */

/** A counter sale by its number, a round by its table and round, an online order by its reference. */
export function flowUnitTitle(t: TFunction, u: FlowUnit): string {
  const ref = (u.order_ref ?? "").trim();
  if (u.kind === "round") {
    const where = (u.table_label ?? ref).trim();
    const round = u.round_number != null ? t("orderFlow.round", { n: u.round_number, defaultValue: "Round {{n}}" }) : "";
    return [where, round].filter(Boolean).join(" · ");
  }
  if (u.kind === "online") return ref || t("orderFlow.kind.online", "Online");
  if (u.order_number != null) return `#${u.order_number}`;
  return ref || t("orderFlow.kind.counter", "Counter");
}

export function flowKindLabel(t: TFunction, kind: string): string {
  if (kind === "round") return t("orderFlow.kind.round", "Dine-in");
  if (kind === "online") return t("orderFlow.kind.online", "Online");
  return t("orderFlow.kind.counter", "Counter");
}

export function flowStepLabel(t: TFunction, u: Pick<FlowUnit, "step" | "on_the_way">): string {
  if (u.on_the_way) return t("orderFlow.step.on_the_way", "On the way");
  switch (u.step) {
    case "ready":
      return t("orderFlow.step.ready", "Ready");
    case "handed_over":
      return t("orderFlow.step.handed_over", "Handed over");
    case "closed_at_till_close":
      return t("orderFlow.step.closed_at_till_close", "Closed at till close");
    case "cancelled":
      return t("orderFlow.step.cancelled", "Cancelled");
    default:
      return t("orderFlow.step.preparing", "Preparing");
  }
}

/** Late is the warning tone; ready and handed over are green; preparing is the accent. */
export function flowTone(u: Pick<FlowUnit, "step" | "late">): StatusTone {
  if (u.late) return "warning";
  switch (u.step) {
    case "ready":
    case "handed_over":
      return "success";
    case "cancelled":
      return "danger";
    case "closed_at_till_close":
      return "neutral";
    default:
      return "accent";
  }
}

/** What happened, for a step's history line. */
export function flowActionLabel(t: TFunction, action: string): string {
  switch (action) {
    case "ready":
      return t("orderFlow.action.ready", "Marked ready");
    case "unready":
      return t("orderFlow.action.unready", "Taken back to preparing");
    case "hand_over":
      return t("orderFlow.action.hand_over", "Handed over");
    case "close_all":
      return t("orderFlow.action.close_all", "Handed over with the whole bill");
    case "reopen":
      return t("orderFlow.action.reopen", "Hand over undone");
    case "till_close":
      return t("orderFlow.action.till_close", "Closed at till close");
    case "cancel":
      return t("orderFlow.action.cancel", "Cancelled");
    default:
      return action;
  }
}

export function flowSourceLabel(t: TFunction, source: string): string {
  switch (source) {
    case "kitchen":
      return t("orderFlow.source.kitchen", "Kitchen");
    case "dashboard":
      return t("orderFlow.source.dashboard", "Dashboard");
    case "system":
      return t("orderFlow.source.system", "System");
    default:
      return t("orderFlow.source.till", "Till");
  }
}

/** Whole minutes between two instants (a wait as the list shows it). */
export const minutesBetween = (from: string, to: string): number =>
  Math.max(0, Math.floor((new Date(to).getTime() - new Date(from).getTime()) / 60_000));

/** Seconds as "4 min 05 s" (a figure of the speed report). */
export function flowDuration(t: TFunction, seconds: number | null | undefined): string {
  if (seconds == null) return "—";
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return t("orderFlow.duration", { m, s, defaultValue: "{{m}} min {{s}} s" });
}
