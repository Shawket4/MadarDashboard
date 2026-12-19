/* eslint-disable */
// @ts-nocheck

export interface StockTransferLine {
  id: string;
  ingredient_name: string;
  /** @nullable */
  note?: string | null;
  org_ingredient_id: string;
  /**
     * `None` until received.
     * @nullable
     */
  qty_received?: number | null;
  /**
     * What was first asked for, once the source has changed `qty_sent`.
     * @nullable
     */
  qty_requested?: number | null;
  /** Asked for while `requested`, planned while `draft`, sent from dispatch on. */
  qty_sent: number;
  /**
     * The source's stock, filled only while `requested` / `draft`.
     * @nullable
     */
  source_on_hand?: number | null;
  /**
     * Piastres per unit between locations (`cost_plus`), frozen at dispatch.
     * @nullable
     */
  transfer_price?: number | null;
  unit: string;
  /**
     * Frozen at dispatch from the source's cost; `None` before dispatch or unknown.
     * @nullable
     */
  unit_cost?: number | null;
}
