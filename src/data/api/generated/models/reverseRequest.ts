/* eslint-disable */
// @ts-nocheck

/**
 * Reverse a posted document or payment. `reason` is required and not blank; `date` defaults to today.
 */
export interface ReverseRequest {
  /** @nullable */
  date?: string | null;
  reason: string;
}
