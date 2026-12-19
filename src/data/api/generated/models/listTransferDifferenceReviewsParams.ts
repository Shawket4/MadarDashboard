/* eslint-disable */
// @ts-nocheck

export type ListTransferDifferenceReviewsParams = {
  /** `open` | `resolved` | `all` (default). */
  state?: string;
  /** Closed on or after (inclusive). */
  from?: string;
  /** Closed before (exclusive). */
  to?: string;
};
