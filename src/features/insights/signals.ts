import type { TFunction } from "i18next";
import type { StatusTone } from "@/components/app/status-pill";

import type { Signal } from "@/data/api/generated/models";
import { fmtMoney, fmtNumber } from "@/lib/format";

/** Quiet chip washes — soft tint per severity, no saturated fills. */
export const SIGNAL_TONE: Record<string, StatusTone> = {
  below_cost: "danger",
  below_target: "warning",
  cost_spike: "warning",
  price_candidate: "info",
  removal_candidate: "neutral",
  recipe_incomplete: "neutral",
};

/** A recipe whose ingredients are priced only in part (`recipe_incomplete`
 *  with `params.partial`, server since the 2026-12 sweep): its cost is unknown,
 *  not missing a recipe. Older servers never send the key. */
const isPartlyCosted = (kind: string, params: unknown): boolean =>
  kind === "recipe_incomplete" &&
  !!params &&
  typeof params === "object" &&
  (params as Record<string, unknown>).partial === true;

/** Short chip label for a signal kind; `params` (the signal's, or a decision's
 *  `detail`) picks the "partly costed" wording of an incomplete recipe. */
export const signalLabel = (t: TFunction, kind: string, params?: unknown): string => {
  if (isPartlyCosted(kind, params)) return t("insights.signals.label.recipe_partial", "Partly costed");
  switch (kind) {
    case "below_cost":
      return t("insights.signals.label.below_cost", "Below cost");
    case "below_target":
      return t("insights.signals.label.below_target", "Below target");
    case "cost_spike":
      return t("insights.signals.label.cost_spike", "Cost spike");
    case "price_candidate":
      return t("insights.signals.label.price_candidate", "Price check");
    case "removal_candidate":
      return t("insights.signals.label.removal_candidate", "No sales");
    case "recipe_incomplete":
      return t("insights.signals.label.recipe_incomplete", "No recipe");
    default:
      return kind;
  }
};

const pct1 = (v: number): string => fmtNumber(v, { maximumFractionDigits: 1 });

/** Plain-language reason templated from `signal.kind` + its evidence params.
 *  Money params arrive as integer piastres; percents on the 0–100 scale. */
export const signalReason = (t: TFunction, signal: Signal): string => {
  const p = signal.params as Record<string, unknown>;
  const num = (k: string): number => (typeof p[k] === "number" ? (p[k] as number) : Number(p[k] ?? 0));
  switch (signal.kind) {
    case "below_cost":
      return t("insights.signals.reason.below_cost", {
        margin: fmtMoney(num("margin")),
        defaultValue: "Sells below cost — margin {{margin}}",
      });
    case "below_target": {
      const base = t("insights.signals.reason.below_target", {
        marginPct: pct1(num("margin_pct")),
        targetPct: pct1(num("target_pct")),
        defaultValue: "Margin {{marginPct}}% is under the {{targetPct}}% target",
      });
      // Adaptive-bar transparency: this kind's evidence bar was raised because
      // the team keeps dismissing it — say so instead of silently moving goalposts.
      if (num("adaptive_bar") > 0) {
        return `${base} ${t("insights.signals.reason.adaptive_note", {
          pts: pct1(num("adaptive_bar")),
          defaultValue: "(bar raised {{pts}} pts — these are often dismissed)",
        })}`;
      }
      return base;
    }
    case "cost_spike":
      return t("insights.signals.reason.cost_spike", {
        ingredient: String(p.ingredient ?? ""),
        pct: pct1(num("pct")),
        defaultValue: "{{ingredient}} cost moved {{pct}}% this period",
      });
    case "price_candidate":
      // Outcome-aware: when the LAST price action on this SKU measurably hurt
      // net margin (volume fell harder than margin rose), the server sends
      // caution instead of a higher suggestion — advise holding/reverting.
      if (p.caution === true) {
        return t("insights.signals.reason.price_candidate_caution", {
          delta: fmtMoney(Math.abs(num("last_margin_per_day_delta"))),
          defaultValue:
            "Still under target, but the last price change cost {{delta}}/day in margin — consider holding or reverting",
        });
      }
      // Elasticity-informed: the suggestion came from this SKU's own measured
      // price/volume history, with a margin-per-day forecast attached.
      if (typeof p.elasticity === "number") {
        return t("insights.signals.reason.price_candidate_learned", {
          price: fmtMoney(num("suggested_price")),
          forecast: fmtMoney(Math.max(0, num("expected_margin_per_day_delta"))),
          defaultValue:
            "Top seller under target — {{price}} is the best measured price (≈+{{forecast}}/day expected, from this item's own sales response)",
        });
      }
      return t("insights.signals.reason.price_candidate", {
        price: fmtMoney(num("suggested_price")),
        defaultValue: "Top seller under target — suggested price {{price}}",
      });
    case "removal_candidate":
      return t("insights.signals.reason.removal_candidate", "No sales this period");
    case "recipe_incomplete":
      if (isPartlyCosted(signal.kind, p))
        return t("insights.signals.reason.recipe_partial", "Some ingredients have no cost yet, so the margin is unknown");
      return t("insights.signals.reason.recipe_incomplete", "Recipe incomplete — cost unknown");
    default:
      return signal.kind;
  }
};
