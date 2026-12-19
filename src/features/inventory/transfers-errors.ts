import type { TFunction } from "i18next";
import { AxiosError } from "axios";

import { getErrorMessage } from "@/data/api/errors";

const KEYS: Record<string, [string, string]> = {
  TRANSFER_NEEDS_ACCEPTANCE: ["needsAcceptance", "This organization needs the other side to accept every transfer. Send it as an offer."],
  TRANSFER_LINES_FIXED: ["linesFixed", "Quantities are fixed once accepted. Make a new offer for more."],
  DISPATCH_MORE_THAN_ACCEPTED: ["dispatchMore", "You can't send more than was accepted."],
  DISPATCH_LESS_NEEDS_NOTE: ["lessNeedsNote", "Say why you're sending less."],
  PARTIAL_RECEIPTS_OFF: ["partialOff", "Partial receipts are off for this organization."],
  DIFFERENCE_RESOLVED: ["differenceResolved", "This difference was already settled."],
  RESOLUTION_DOESNT_FIT: ["resolutionDoesntFit", "That way of settling doesn't fit this difference."],
};

/** The new Release D refusal codes read from inventory.transfers.errors.*; everything else as before. */
export function transferErrorMessage(e: unknown, t: TFunction): string {
  const code = e instanceof AxiosError ? (e.response?.data as { code?: unknown } | undefined)?.code : undefined;
  const hit = typeof code === "string" ? KEYS[code] : undefined;
  return hit ? t(`inventory.transfers.errors.${hit[0]}`, hit[1]) : getErrorMessage(e);
}
