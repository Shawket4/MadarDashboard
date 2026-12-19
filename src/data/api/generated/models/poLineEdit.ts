/* eslint-disable */
// @ts-nocheck
import type { LinePriceSource } from './linePriceSource';

/**
 * One line of a replaced line set (`PATCH /orders/{id}`). Costs as a
 * purchase line carries them: the invoice total (`line_cost`) wins over an
 * older client's per-unit `unit_cost`.
 */
export interface PoLineEdit {
  /**
     * The line being kept; absent for a new one.
     * @nullable
     */
  id?: string | null;
  /** @nullable */
  line_cost?: number | null;
  org_ingredient_id: string;
  /** @nullable */
  price_line_id?: string | null;
  price_source?: LinePriceSource | null;
  purchase_unit: string;
  quantity_ordered: number;
  /** @nullable */
  unit_cost?: number | null;
}
