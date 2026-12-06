/* eslint-disable */
// @ts-nocheck

export interface DiagRequest {
  /** @nullable */
  branch_id?: string | null;
  /** @nullable */
  branch_name?: string | null;
  /**
     * `dump` | `closed` | `expired`.
     * @nullable
     */
  close_reason?: string | null;
  /** @nullable */
  closed_at?: string | null;
  /** @nullable */
  device_code?: string | null;
  /** @nullable */
  device_id?: string | null;
  /**
     * The live (receiving or complete) upload into it.
     * @nullable
     */
  dump_id?: string | null;
  expires_at: string;
  id: string;
  /** `device` | `branch` | `anyone`. */
  mode: string;
  /** @nullable */
  note?: string | null;
  opened_at: string;
  org_id: string;
  org_name: string;
  /** `open` | `filled` | `expired` | `closed`. */
  state: string;
}
