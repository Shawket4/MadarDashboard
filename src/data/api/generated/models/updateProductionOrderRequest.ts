/* eslint-disable */
// @ts-nocheck
import type { ProductionInputEdit } from './productionInputEdit';

/**
 * `PATCH /production/orders/{id}`.
 */
export interface UpdateProductionOrderRequest {
  /**
     * `null` clears the due date; absent leaves it.
     * @nullable
     */
  due_date?: string | null;
  /**
     * In progress only; saved, not posted.
     * @nullable
     */
  good_qty?: number | null;
  /**
     * In progress only.
     * @nullable
     */
  inputs?: ProductionInputEdit[] | null;
  /**
     * `null` clears the note; absent leaves it.
     * @nullable
     */
  note?: string | null;
  /**
     * Draft only; re-scales the inputs.
     * @nullable
     */
  planned_qty?: number | null;
  /**
     * In progress only; saved, not posted.
     * @nullable
     */
  scrap_qty?: number | null;
}
