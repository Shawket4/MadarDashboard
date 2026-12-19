/* eslint-disable */
// @ts-nocheck
import type { AllocationInput } from './allocationInput';
import type { PaymentMethod } from './paymentMethod';

/**
 * `POST /purchasing/orgs/{org_id}/payments`.
 */
export interface CreateSupplierPayment {
  /** @nullable */
  allocations?: AllocationInput[] | null;
  amount: number;
  /** Default true: oldest due first. */
  auto_allocate?: boolean;
  /** @nullable */
  branch_id?: string | null;
  /** @nullable */
  client_ref?: string | null;
  method: PaymentMethod;
  /** @nullable */
  note?: string | null;
  /** @nullable */
  paid_on?: string | null;
  /** Default false. */
  post?: boolean;
  /** @nullable */
  reference?: string | null;
  /** @nullable */
  scheduled_for?: string | null;
  supplier_id: string;
  /**
     * Required for `till_cash`.
     * @nullable
     */
  till_id?: string | null;
}
