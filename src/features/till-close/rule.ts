/**
 * Till report after close (Release D, A1): what a till shows the moment a
 * teller closes it. `show` is today's behaviour (the Z report); `hide` shows
 * "Till closed" and the teller's own count only. The business sets it, a
 * branch may keep its own, and a person may keep their own; the most specific
 * one wins (person, then branch, then business).
 *
 * Wire values come from the server's `TillCloseReport`; a backend from before
 * the setting sends nothing, which reads as `show`.
 */
import type { TFunction } from "i18next";

export const TILL_CLOSE_REPORTS = ["show", "hide"] as const;
export type TillCloseReport = (typeof TILL_CLOSE_REPORTS)[number];

/** An absent or unknown value is today's behaviour: show. */
export const asTillCloseReport = (v: unknown): TillCloseReport => (v === "hide" ? "hide" : "show");

/** A level's own setting: null (or absent) follows the level above. */
export const ownTillCloseReport = (v: unknown): TillCloseReport | null => (v == null ? null : asTillCloseReport(v));

/** The one-line rule in a choice: "Show" / "Hide". */
export const tillCloseLabel = (t: TFunction, v: TillCloseReport): string =>
  v === "hide" ? t("tillClose.hide", "Hide") : t("tillClose.show", "Show");

/** The rule as a word inside "Follow the business: {rule}". */
export const tillCloseRuleWord = (t: TFunction, v: TillCloseReport): string =>
  v === "hide" ? t("tillClose.ruleHide", "hide") : t("tillClose.ruleShow", "show");

/** What the rule does, as the end of a hint sentence. */
export const tillCloseSentence = (t: TFunction, v: TillCloseReport): string =>
  v === "hide"
    ? t("tillClose.sentenceHide", "the till shows “Till closed” and the teller's own count only.")
    : t("tillClose.sentenceShow", "the till shows its report and the Print button.");

/** What the till shows after closing, for the summary table. */
export const tillCloseOutcome = (t: TFunction, v: TillCloseReport): string =>
  v === "hide"
    ? t("tillClose.outcomeHide", "Till closed, own count only")
    : t("tillClose.outcomeShow", "The report and the Print button");

/** The first-person-free note every control carries: Hide needs a newer till. */
export const tillCloseVersionNote = (t: TFunction): string =>
  t("tillClose.versionNote", "Hide needs POS 0.28 or later. Older tills keep showing the report.");
