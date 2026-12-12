/* eslint-disable */
// @ts-nocheck
import type { ReplayFlagDetails } from './replayFlagDetails';

/**
 * One offline act that was accepted despite failing the permission re-check
 * (PERMISSIONS_ARCHITECTURE §4.4.5). The money already moved; this is the
 * owner's notice, not a rollback.
 */
export interface ReplayFlag {
  /**
     * The person whose approval the flag is about (an `approved_offline`
     * flag), by name. Additive.
     * @nullable
     */
  approver_name?: string | null;
  author_id: string;
  /** @nullable */
  author_name?: string | null;
  /** @nullable */
  branch_id?: string | null;
  /** The `resource:action` cell the author did not hold. */
  capability: string;
  /** When it reached us. The gap is the offline window. */
  created_at: string;
  /**
     * What the owner needs beside the reason (additive, sweep 2026-12-11):
     * `bill_mismatch` both totals and why; `settled_twice` both tills and the
     * amount; `approved_offline` the approver and the figures;
     * `author_not_on_device` who the op named and the device; `discarded`
     * the op, its amount and whose approval; `pin_wrong_branch` the attempts;
     * `value_unknown` `stated_value_minor` and the approver. `{}` when there
     * is nothing more to say. A reader opened by a server-checked approval
     * gets no `envelope`; a bare one from a till before tokens gets `{}`.
     */
  details: ReplayFlagDetails;
  id: number;
  /** When the act happened on the device. */
  occurred_at: string;
  /** The replayed op, e.g. `CashMovement`. */
  op: string;
  /**
     * `stale_snapshot` — they held it when they acted and the device had not
     * heard the revocation yet. `unauthorized_offline` — nothing explains it.
     * `pin_wrong_branch` — their correct PIN was typed at a branch they may
     * not sign in at (`op` = `PinSignIn`, `details.attempts` counts the tries).
     * About a BILL, not a permission: `bill_mismatch` — a queued sale or
     * settle whose total differed from the server's bill, booked at what the
     * till took (`details`: both totals and why); `settled_twice` — one bill
     * paid on two tills offline (`details`: both tills and the amount).
     * About trust (sweep 2026-12-11): `approved_offline` — a manager's
     * approval the server did not check (no token), booked; `details` name the
     * approver; `author_not_on_device` — the op named someone not signed in on
     * that till, booked under the sender; `discarded` — a refused record was
     * thrown away on the till; `value_unknown` (review round 1) — a waste the
     * server could not value, approved (server-checked) for the till's figure.
     */
  reason: string;
  /** @nullable */
  reviewed_at?: string | null;
  /** @nullable */
  reviewed_by?: string | null;
}
