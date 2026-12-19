/* eslint-disable */
// @ts-nocheck
import type { BillControl } from './billControl';
import type { PriceAgainst } from './priceAgainst';

/**
 * A match warning on a bill line or on the whole bill. Warnings never block
 * by themselves: the organization's `bill_match_blocks` setting decides
 * whether posting needs an approver.
 */
export type MatchWarning = {
  base: BillControl;
  base_qty: number;
  billed_qty: number;
  kind: 'qty_over';
  over_qty: number;
} | {
  against: PriceAgainst;
  /** Signed piastres: bill minus base, at the line's quantity. */
  amount: number;
  /** Signed, basis points of the base price. */
  diff_bp: number;
  kind: 'price_off';
  tolerance_bp: number;
} | {
  kind: 'duplicate_number';
  other_doc_id: string;
  other_ref: string;
};
