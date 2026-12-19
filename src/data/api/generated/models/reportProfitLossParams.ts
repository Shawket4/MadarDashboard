/* eslint-disable */
// @ts-nocheck

export type ReportProfitLossParams = {
  /** First day. */
  from: string;
  /** Last day. */
  to: string;
  /** Only this location. */
  branch_id?: string;
  /** First day of the comparison period. */
  compare_from?: string;
  /** Last day of the comparison period. */
  compare_to?: string;
  /** Split every row by location. */
  by_branch?: boolean;
};
