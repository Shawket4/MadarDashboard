/* eslint-disable */
// @ts-nocheck
import type { PaymentMethod } from './paymentMethod';
import type { PaymentStatus } from './paymentStatus';

export type ListSupplierPaymentsParams = {
  status?: PaymentStatus;
  supplier_id?: string;
  branch_id?: string;
  method?: PaymentMethod;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
};
