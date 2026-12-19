/* eslint-disable */
// @ts-nocheck
import type { AllocationSource } from './allocationSource';

/**
 * Money set against an installment.
 */
export interface AllocationView {
  allocated_on: string;
  amount: number;
  from_id: string;
  from_kind: AllocationSource;
  from_ref: string;
  id: string;
  installment_id: string;
  installment_seq: number;
  /** @nullable */
  released_on?: string | null;
  to_doc_id: string;
  to_ref: string;
}
