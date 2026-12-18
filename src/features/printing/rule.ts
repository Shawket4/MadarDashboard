/**
 * When a till prints kitchen chits (owner, 2026-12-18): automatically after
 * the receipt, or only when the Kitchen button is tapped. The business sets
 * it, a branch may keep its own, and each till may change it for itself.
 *
 * The generated client does not carry these fields yet, so the wire shapes
 * are extended here; once it is regenerated they are simply the same fields.
 */
import type { TFunction } from "i18next";

export const KITCHEN_CHIT_PRINTS = ["auto_after_receipt", "on_tap"] as const;
export type KitchenChitPrint = (typeof KITCHEN_CHIT_PRINTS)[number];

/** A backend from before the setting sends nothing: that is the automatic rule. */
export const asKitchenChitPrint = (v: unknown): KitchenChitPrint => (v === "on_tap" ? "on_tap" : "auto_after_receipt");

export const kitchenChitPrintLabel = (t: TFunction, v: KitchenChitPrint): string =>
  v === "on_tap"
    ? t("printing.onTap", "Only when the Kitchen button is tapped")
    : t("printing.auto", "Automatically after the receipt");
