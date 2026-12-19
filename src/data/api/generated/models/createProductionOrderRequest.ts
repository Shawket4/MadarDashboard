/* eslint-disable */
// @ts-nocheck

/**
 * `POST /production/branches/{branch_id}/orders` (draft).
 */
export interface CreateProductionOrderRequest {
  /** @nullable */
  client_ref?: string | null;
  /** @nullable */
  due_date?: string | null;
  /** @nullable */
  note?: string | null;
  output_item_id: string;
  planned_qty: number;
}
