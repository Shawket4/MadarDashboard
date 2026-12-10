/* eslint-disable */
// @ts-nocheck

export type OrderFlowSpeedReportParams = {
  /** First branch-local day, `YYYY-MM-DD` (inclusive). */
  from: string;
  /** Last branch-local day, `YYYY-MM-DD` (inclusive). */
  to: string;
  /** One branch. Absent: every branch the caller may read. */
  branch_id?: string;
};
