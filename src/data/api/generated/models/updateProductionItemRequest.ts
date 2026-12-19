/* eslint-disable */
// @ts-nocheck

/**
 * `PATCH /production/items/{org_ingredient_id}`.
 */
export interface UpdateProductionItemRequest {
  /** @nullable */
  is_producible?: boolean | null;
  /**
     * `null` clears the shelf life; absent leaves it.
     * @nullable
     */
  shelf_life_days?: number | null;
}
