/* eslint-disable */
// @ts-nocheck

export type GetLoyaltyMemberParams = {
  /** Scopes the thresholds shown. Omit to use the org default. */
  branch_id?: string;
  /** Name or phone fragment. */
  q?: string;
  limit?: number;
  offset?: number;
};
