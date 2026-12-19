/* eslint-disable */
// @ts-nocheck
import type { BillControl } from './billControl';

/**
 * `GET/PUT /purchasing/orgs/{org_id}/settings`.
 */
export interface PurchasingSettings {
  bill_control: BillControl;
  bill_match_blocks: boolean;
  bill_price_tolerance_bp: number;
  /** @nullable */
  po_approve_over?: number | null;
}
