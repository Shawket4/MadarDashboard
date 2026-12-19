/* eslint-disable */
// @ts-nocheck

/**
 * Receipts minus returns per month, supplier, branch and item, in base units.
 */
export interface PurchaseReportRow {
  branch_id: string;
  branch_name: string;
  item_name: string;
  month: string;
  org_ingredient_id: string;
  qty_net: number;
  qty_received: number;
  qty_returned: number;
  /** @nullable */
  supplier_id?: string | null;
  /** @nullable */
  supplier_name?: string | null;
  unit: string;
  value_net: number;
  value_received: number;
  value_returned: number;
}
