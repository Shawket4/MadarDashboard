/* eslint-disable */
// @ts-nocheck

/**
 * What we owe one supplier.
 */
export interface SupplierBalanceRow {
  balance: number;
  /** @nullable */
  last_payment_amount?: number | null;
  /** @nullable */
  last_payment_on?: string | null;
  on_account: number;
  open_bills: number;
  overdue: number;
  supplier_id: string;
  supplier_name: string;
}
