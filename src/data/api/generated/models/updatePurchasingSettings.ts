/* eslint-disable */
// @ts-nocheck
import type { BillControl } from './billControl';

/**
 * `PUT /purchasing/orgs/{org_id}/settings`. Every field optional; an absent
 * field is unchanged and `po_approve_over: null` clears the threshold.
 */
export interface UpdatePurchasingSettings {
  bill_control?: BillControl | null;
  /** @nullable */
  bill_match_blocks?: boolean | null;
  /** @nullable */
  bill_price_tolerance_bp?: number | null;
  /** @nullable */
  po_approve_over?: number | null;
}
