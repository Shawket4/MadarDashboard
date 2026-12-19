/* eslint-disable */
// @ts-nocheck

/**
 * One installment on the due schedule.
 */
export interface DueLine {
  amount: number;
  /** @nullable */
  branch_name?: string | null;
  doc_id: string;
  due_date: string;
  installment_id: string;
  installments_of: number;
  ref: string;
  residual: number;
  /** Sum of draft-payment allocations on it. */
  scheduled: number;
  seq: number;
  supplier_id: string;
  supplier_name: string;
}
