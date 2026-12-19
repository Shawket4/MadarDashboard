/* eslint-disable */
// @ts-nocheck
import type { SupplierDoc } from './supplierDoc';

/**
 * One page of supplier documents.
 */
export interface SupplierDocPage {
  items: SupplierDoc[];
  total: number;
}
