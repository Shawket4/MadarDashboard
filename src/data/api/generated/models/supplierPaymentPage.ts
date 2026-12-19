/* eslint-disable */
// @ts-nocheck
import type { SupplierPayment } from './supplierPayment';

/**
 * One page of supplier payments.
 */
export interface SupplierPaymentPage {
  items: SupplierPayment[];
  total: number;
}
