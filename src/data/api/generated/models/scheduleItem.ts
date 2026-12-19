/* eslint-disable */
// @ts-nocheck

/**
 * One installment to schedule a payment for.
 */
export interface ScheduleItem {
  /** @nullable */
  amount?: number | null;
  installment_id: string;
  scheduled_for: string;
}
