/* eslint-disable */
// @ts-nocheck

export interface AdjustRequest {
  branch_id: string;
  /**
     * Client-minted idempotency key (sweep T4): the same save sent again
     * with it is answered with the first answer, never recorded twice.
     * @nullable
     */
  client_ref?: string | null;
  customer_id: string;
  /** @nullable */
  note?: string | null;
  /** Signed. Negative takes points away. */
  points: number;
  /**
     * The stamp track (2–4) to adjust; absent = track 1 (the balance above).
     * @minimum 0
     * @nullable
     */
  track?: number | null;
}
