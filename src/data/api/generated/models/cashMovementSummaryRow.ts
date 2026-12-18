/* eslint-disable */
// @ts-nocheck

export interface CashMovementSummaryRow {
  amount: number;
  /** @nullable */
  corrects_id?: string | null;
  /** @nullable */
  corrects_kind?: string | null;
  created_at: string;
  id: string;
  kind: string;
  moved_by_name: string;
  note: string;
  /**
     * A stock purchase's inventory item and its name (labels). Additive.
     * @nullable
     */
  payout_item_id?: string | null;
  /** @nullable */
  payout_item_name?: string | null;
  /**
     * A pay-out's type (`PayoutType`'s words); `null` = Unspecified. A label:
     * no figure of the report reads it. Additive.
     * @nullable
     */
  payout_type?: string | null;
}
