/* eslint-disable */
// @ts-nocheck

/**
 * `POST /purchasing/orgs/{org_id}/docs/from-orders`: a draft bill of what is left to bill on the orders.
 */
export interface BillFromOrders {
  /** @nullable */
  branch_id?: string | null;
  /** @nullable */
  client_ref?: string | null;
  /** @nullable */
  doc_date?: string | null;
  purchase_order_ids: string[];
  /** @nullable */
  supplier_number?: string | null;
}
