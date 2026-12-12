/* eslint-disable */
// @ts-nocheck
import type { OfflineTellerCredential } from './offlineTellerCredential';

export interface OfflineAuthBundle {
  /**
     * The device's branch.
     * @nullable
     */
  branch_id?: string | null;
  generated_at: string;
  /**
     * The branch's LAN key, hex: `HMAC-SHA256(org secret, branch_id)`, exactly
     * the key a till used to derive from the org secret, so old and new tills
     * of one branch still talk.
     * @nullable
     */
  lan_branch_key?: string | null;
  /**
     * Empty: the org-wide LAN secret no longer leaves the server (sweep
     * 2026-12-11). Kept on the wire for old readers; see `lan_branch_key`.
     */
  lan_secret: string;
  org_id: string;
  /**
     * All PIN-login credentials for the org (tellers, waiters, and kitchen
     * devices). Field name kept as `tellers` for wire compatibility; it carries
     * every offline-capable role, distinguished by `role`.
     */
  tellers: OfflineTellerCredential[];
}
