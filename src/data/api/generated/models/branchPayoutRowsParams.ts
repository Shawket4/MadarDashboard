/* eslint-disable */
// @ts-nocheck

export type BranchPayoutRowsParams = {
  /** Tills OPENED at or after this instant. */
  from?: string;
  /** Tills OPENED at or before this instant. */
  to?: string;
  /**
   * Read the list a page at a time, for an export (no cap: exports are
   * every row): at most this many pay-outs (1 to [`MAX_PAYOUT_ROWS_PAGE`];
   * more is clamped), newest first. Absent, the answer is the whole list in
   * one body, refused past [`MAX_PAYOUT_ROWS`], as before. Additive.
   * @minimum 1
   * @maximum 2000
   */
  limit?: number;
  /**
   * Pay-outs to skip before the page (with `limit`; default 0).
   * @minimum 0
   */
  offset?: number;
};
