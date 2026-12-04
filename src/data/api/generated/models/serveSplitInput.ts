/* eslint-disable */
// @ts-nocheck
import type { ServeSplitLineInput } from './serveSplitLineInput';
import type { ServeTipInput } from './serveTipInput';

/**
 * Who served what, when a sale is split across people. Additive and
 * optional: a till that never sends it credits the sale to `sold_by` as
 * before. Attribution only: the server keeps what is valid, gives the rest
 * to `sold_by`, and never refuses the sale over it.
 */
export interface ServeSplitInput {
  /**
     * The lines that have people on them. A line left out, or units left
     * without a person, go to `sold_by`.
     */
  lines?: ServeSplitLineInput[];
  /**
     * The tip, by person. Used when it names only people of the split and
     * adds up to `tip_amount`; otherwise the tip is shared in proportion to
     * each person's items.
     */
  tips?: ServeTipInput[];
}
