/* eslint-disable */
// @ts-nocheck

export type ListLoyaltyMembersParams = {
  /** Scopes the thresholds shown. Omit to use the org default. */
  branch_id?: string;
  /** Name or phone fragment. */
  q?: string;
  limit?: number;
  offset?: number;
};
