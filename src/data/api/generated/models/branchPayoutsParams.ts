/* eslint-disable */
// @ts-nocheck

export type BranchPayoutsParams = {
  /** Tills OPENED at or after this instant. */
  from?: string;
  /** Tills OPENED at or before this instant. */
  to?: string;
  /**
   * The trend's periods: `day` (default), `week` (starting Saturday) or
   * `month`, of the tills' business dates.
   */
  granularity?: string;
};
