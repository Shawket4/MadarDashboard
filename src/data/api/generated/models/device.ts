/* eslint-disable */
// @ts-nocheck
import type { DeviceKind } from './deviceKind';

export interface Device {
  /** @nullable */
  app_version?: string | null;
  /** @nullable */
  branch_id?: string | null;
  code: string;
  /** Another live device at the same branch uses the same code. */
  code_conflict: boolean;
  /** @nullable */
  credential_keyed_at?: string | null;
  /**
     * Who keyed this till by signing in on it (a tablet bound the old way;
     * review round 1, S1), and when. Null for a key an activation code gave.
     * @nullable
     */
  credential_keyed_by_name?: string | null;
  /**
     * When this till first showed its own key (on replay or the offline
     * bundle). From then on its ops vouch for who signed in on it only with
     * the key (review round 3, R3-S2). Null until then, and after a new key
     * or the owner's reset (T1b, R4-S2).
     * @nullable
     */
  credential_seen_at?: string | null;
  /** @nullable */
  credential_seen_reset_at?: string | null;
  /**
     * Who last reset that mark (the owner's reset), and when. Null for a
     * till nobody reset (T1b review, N2).
     * @nullable
     */
  credential_seen_reset_by_name?: string | null;
  first_seen_at: string;
  id: string;
  kind: DeviceKind;
  /** @nullable */
  label?: string | null;
  last_seen_at: string;
  org_id: string;
  /**
     * The Free plan switched this till off (it is not its branch's active
     * one): it shows "This till isn't active" instead of the sell screen.
     * Always `false` on Paid.
     */
  plan_inactive?: boolean;
  /** @nullable */
  platform?: string | null;
  /** @nullable */
  retired_at?: string | null;
}
