/* eslint-disable */
// @ts-nocheck

export interface VarianceRow {
  /** Book stock the difference is measured against (at finalize). */
  book_qty: number;
  category_name: string;
  /** @nullable */
  counted_qty?: number | null;
  ingredient_name: string;
  /**
     * True when the row is short by the org threshold or more, or counted at
     * double its book stock or more. A smaller surplus is not flagged.
     */
  is_flagged: boolean;
  /** Book stock when the count opened. */
  opening_qty: number;
  org_ingredient_id: string;
  unit: string;
  /** @nullable */
  unit_cost?: number | null;
  /**
     * The unit cost at full precision, when the count kept it (see
     * `StocktakeItem::unit_cost_exact`); `variance_value` uses it.
     * @nullable
     */
  unit_cost_exact?: number | null;
  /**
     * counted − book.
     * @nullable
     */
  variance?: number | null;
  /** @nullable */
  variance_reason?: string | null;
  /**
     * variance × unit_cost in piastres; `null` when cost unknown.
     * @nullable
     */
  variance_value?: number | null;
}
