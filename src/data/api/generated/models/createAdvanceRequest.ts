/* eslint-disable */
// @ts-nocheck

export interface CreateAdvanceRequest {
  amount_piastres: number;
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  /**
     * Admin-only; omitted on `/staff/me/*`.
     * @nullable
     */
  employee_id?: string | null;
  /**
     * Defaults to 1 — repaid in full from the next payslip.
     * @nullable
     */
  installments?: number | null;
  /** @nullable */
  reason?: string | null;
}
