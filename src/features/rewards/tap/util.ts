/**
 * Tap to identify (NFC stands), the dashboard half: the vocabulary the card
 * and its prefetch share.
 *
 * A stand is one printed tag at a counter. Its address is what the tag holds
 * and what its printed code holds; it belongs to a BRANCH, so the card has
 * nothing to show in "All branches".
 */
import { z } from "zod";

import type { Device } from "@/data/api/generated/models";

/** `GET /loyalty/taps/settings` for a branch: the page's key and its prefetch's. */
export const tapSettingsParams = (branchId: string) => ({ branch_id: branchId });

/** The till picker's value for "every till at the branch" (`device_id: null` on the wire). */
export const EVERY_TILL = "all";

/** The server's rule for a stand's name (`clean_name`): 1 to 60 characters, trimmed. */
export const STAND_NAME_MAX = 60;
export const standNameSchema = z.object({ name: z.string().trim().min(1).max(STAND_NAME_MAX) });
export type StandNameInput = z.input<typeof standNameSchema>;
export type StandNameValues = z.output<typeof standNameSchema>;

/**
 * The tills a stand may ring: the branch's live POS installs (the server
 * refuses anything else, `LOYALTY_TAP_TILL_INVALID`), named by code and by
 * label where they have one.
 */
export function tillOptions(devices: readonly Device[] | undefined): { id: string; label: string }[] {
  return (devices ?? [])
    .filter((d) => d.kind === "pos" && !d.retired_at)
    .map((d) => ({ id: d.id, label: d.label?.trim() ? `${d.code} · ${d.label.trim()}` : d.code }));
}

/** The picker's choice as the request's `device_id`: always present, `null` for every till. */
export const tillDeviceId = (value: string): string | null => (value === EVERY_TILL ? null : value);
