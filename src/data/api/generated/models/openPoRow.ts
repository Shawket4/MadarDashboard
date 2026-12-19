/* eslint-disable */
// @ts-nocheck

/**
 * One open purchase-order line.
 */
export interface OpenPoRow {
  branch_id: string;
  branch_name: string;
  /** @nullable */
  expected_at?: string | null;
  item_name: string;
  late: boolean;
  ordered: number;
  purchase_order_id: string;
  purchase_order_line_id: string;
  purchase_unit: string;
  received: number;
  /** @nullable */
  reference?: string | null;
  remaining: number;
  remaining_value: number;
  returned: number;
  status: string;
  /** @nullable */
  supplier_id?: string | null;
  /** @nullable */
  supplier_name?: string | null;
}
