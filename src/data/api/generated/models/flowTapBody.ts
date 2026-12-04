/* eslint-disable */
// @ts-nocheck

/**
 * The live route's body: the tap and the branch it was made at.
 */
export interface FlowTapBody {
  action: string;
  /** @nullable */
  at?: string | null;
  branch_id: string;
  event_id: string;
  /** @nullable */
  track_token?: string | null;
  /** @nullable */
  unit_id?: string | null;
}
