/* eslint-disable */
// @ts-nocheck

export type ListLoyaltyMembersParams = {
  /** Scopes the thresholds shown. Omit to use the org default. */
  branch_id?: string;
  /** Name or phone fragment. */
  q?: string;
  limit?: number;
  offset?: number;
  /**
   * Continue after this row, `<enrolled_at>,<id>` of the last one received
   * (a keyset walk in the list's order, newest joined first; `offset` is
   * then ignored), so a member leaving mid-export cannot push another out
   * of the file (review F6).
   */
  after?: string;
};
