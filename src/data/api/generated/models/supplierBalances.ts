/* eslint-disable */
// @ts-nocheck
import type { SupplierBalanceRow } from './supplierBalanceRow';

/**
 * Supplier balances as of a date.
 */
export interface SupplierBalances {
  as_of: string;
  rows: SupplierBalanceRow[];
  total_balance: number;
  total_overdue: number;
}
