/* eslint-disable */
// @ts-nocheck
import type { FlowTapBodyServe } from './flowTapBodyServe';

/**
 * The live route's body: the tap and the branch it was made at.
 */
export interface FlowTapBody {
  action: string;
  /** @nullable */
  at?: string | null;
  branch_id: string;
  event_id: string;
  /**
     * Who served what this tap hands over, on a branch that asks "Who's
     * serving?" at the handover: `{"charger": true}` (whoever charged),
     * `{"person": id}`, or `{"lines": [{"key", "served_by": [{"person",
     * "units"}]}]}` (split by item; a counter sale's line key is its
     * position, a bill's its line id). Read on `hand_over` and `close_all`
     * only, leniently: one that cannot be read names nobody. Additive.
     * @nullable
     */
  serve?: FlowTapBodyServe;
  /** @nullable */
  track_token?: string | null;
  /** @nullable */
  unit_id?: string | null;
}
