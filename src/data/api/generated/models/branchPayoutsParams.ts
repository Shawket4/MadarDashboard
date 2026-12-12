/* eslint-disable */
// @ts-nocheck

export type BranchPayoutsParams = {
  /** Tills OPENED at or after this instant. Required (400 without). */
  from?: string;
  /** Tills OPENED at or before this instant. Required (400 without). */
  to?: string;
  /**
   * The trend's periods: `day` (default), `week` (starting Saturday) or
   * `month`, of the tills' business dates.
   */
  granularity?: string;
};
