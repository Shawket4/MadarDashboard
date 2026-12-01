/* eslint-disable */
// @ts-nocheck

/**
 * What the confirmation page needs to draw itself.
 */
export interface TapStandInfo {
  /**
     * The stand is live: its branch has taps on. `false` for an unknown or
     * retired stand too; the page says the same thing for all of them.
     */
  active: boolean;
  /**
     * The branch, for the page's branding and its join link. Absent when not
     * active.
     * @nullable
     */
  branch_id?: string | null;
  /** This browser is linked to a member of this shop. */
  linked: boolean;
  /**
     * The linked member's name, to greet them and to offer "not you?".
     * @nullable
     */
  name?: string | null;
  /** @nullable */
  org_id?: string | null;
}
