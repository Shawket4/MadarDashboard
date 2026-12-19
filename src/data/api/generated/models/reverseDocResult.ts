/* eslint-disable */
// @ts-nocheck
import type { SupplierDocFull } from './supplierDocFull';

/**
 * `POST /purchasing/docs/{id}/reverse`.
 */
export interface ReverseDocResult {
  counter: SupplierDocFull;
  doc: SupplierDocFull;
}
