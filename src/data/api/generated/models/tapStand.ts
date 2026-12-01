/* eslint-disable */
// @ts-nocheck

/**
 * One printed tag.
 */
export interface TapStand {
  branch_id: string;
  created_at: string;
  /**
     * The one till it rings; absent: every till at the branch.
     * @nullable
     */
  device_id?: string | null;
  id: string;
  name: string;
  /** What to write on the tag, and what the printed code holds. */
  url: string;
}
