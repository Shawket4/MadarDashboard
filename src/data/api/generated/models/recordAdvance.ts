/* eslint-disable */
// @ts-nocheck

export interface RecordAdvance {
  amount_piastres: number;
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  employee_id: string;
  /**
     * 1 = in full from the next payslip (AV-3).
     * @nullable
     */
  installments?: number | null;
  /** @nullable */
  reason?: string | null;
}
