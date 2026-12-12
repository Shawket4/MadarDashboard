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
