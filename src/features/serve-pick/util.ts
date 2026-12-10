/**
 * "Who's serving?" (owner, 2026-12-09): when a till asks who served a sale.
 * The organisation sets the rule (Settings › Who's serving) and a branch may
 * keep its own (Branches); `null` on a branch follows the business, which is
 * not the same as Off. The server resolves the two (`serve_pick_effective`);
 * these are the words both screens use for each rule.
 *
 * At handover only applies where the order flow is on: a branch with it off,
 * and every online order, still asks at Charge (the till's rule).
 */
import type { TFunction } from "i18next";

import type { Branch, ServePick } from "@/data/api/generated/models";

export const SERVE_PICKS: readonly ServePick[] = ["off", "at_charge", "at_handover"];

/** A rule's name: Off, At Charge, At handover. */
export const servePickLabel = (t: TFunction, v: ServePick): string =>
  ({
    off: t("servePick.off", "Off"),
    at_charge: t("servePick.atCharge", "At Charge"),
    at_handover: t("servePick.atHandover", "At handover"),
  })[v];

/** What a rule does, in one line. */
export const servePickHint = (t: TFunction, v: ServePick): string =>
  ({
    off: t("servePick.offHint", "Each sale is credited to whoever is signed in on the till."),
    at_charge: t("servePick.atChargeHint", "The till asks who's serving before it takes the payment."),
    at_handover: t(
      "servePick.atHandoverHint",
      "The till takes the payment first and asks who served each order when it is handed over. Online orders are still asked at Charge, and branches with the order flow off ask at Charge.",
    ),
  })[v];

/**
 * The business's rule as far as this screen knows it: the organisation's own
 * when it could be read (only someone with `org.settings.read` can), else what
 * a branch that follows the business resolves to, else unknown.
 */
export const businessServePick = (
  org: { serve_pick?: ServePick } | undefined,
  branch: Pick<Branch, "serve_pick" | "serve_pick_effective"> | null | undefined,
): ServePick | undefined =>
  org?.serve_pick ?? (branch && branch.serve_pick == null ? branch.serve_pick_effective : undefined);
