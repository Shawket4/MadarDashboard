/* eslint-disable */
// @ts-nocheck
import type { AllocationView } from './allocationView';
import type { PaymentMethod } from './paymentMethod';
import type { PaymentStatus } from './paymentStatus';

/**
 * A payment to a supplier.
 */
export interface SupplierPayment {
  allocated: number;
  allocations: AllocationView[];
  amount: number;
  /** @nullable */
  branch_id?: string | null;
  /** @nullable */
  branch_name?: string | null;
  created_at: string;
  created_by: string;
  id: string;
  method: PaymentMethod;
  /** @nullable */
  note?: string | null;
  number: number;
  org_id: string;
  /** @nullable */
  paid_on?: string | null;
  /** @nullable */
  posted_at?: string | null;
  /** @nullable */
  posted_by?: string | null;
  /** `PY-44`. */
  ref: string;
  /** @nullable */
  reference?: string | null;
  /** @nullable */
  reverse_reason?: string | null;
  /** @nullable */
  reversed_on?: string | null;
  /** @nullable */
  scheduled_for?: string | null;
  status: PaymentStatus;
  supplier_id: string;
  supplier_name: string;
  /** @nullable */
  till_cash_movement_id?: string | null;
  /** @nullable */
  till_id?: string | null;
  unallocated: number;
}
