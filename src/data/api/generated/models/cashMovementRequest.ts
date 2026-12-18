/* eslint-disable */
// @ts-nocheck
import type { CashMovementKind } from './cashMovementKind';
import type { PayoutType } from './payoutType';

export interface CashMovementRequest {
  amount: number;
  /** @nullable */
  client_ref?: string | null;
  /** @nullable */
  corrects_id?: string | null;
  /** @nullable */
  created_at?: string | null;
  /** @nullable */
  device_id?: string | null;
  /**
     * A pay-out handed to an employee for shop purchases: logged in Dawam as
     * their expense advance, never deducted (AV-8).
     * @nullable
     */
  expense_advance_to?: string | null;
  kind?: CashMovementKind | null;
  note: string;
  /**
     * For a stock purchase only: the org inventory item it bought. A label:
     * no stock movement, no cost, no PO. Live, another org's item is a 404;
     * on replay it is dropped.
     * @nullable
     */
  payout_item_id?: string | null;
  payout_type?: PayoutType | null;
}
