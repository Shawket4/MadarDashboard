/* eslint-disable */
// @ts-nocheck

/**
 * One pay-out, for the page's list and its export.
 */
export interface PayoutRow {
  /** Positive: the cash that left. */
  amount: number;
  branch_code: string;
  branch_id: string;
  branch_name: string;
  /** The till's business date (the day it opened, branch zone). */
  business_date: string;
  /** A correction reversed it: it is out of every total. */
  corrected: boolean;
  created_at: string;
  /** Handed to an employee as a Dawam expense advance. */
  expense_advance: boolean;
  id: string;
  note: string;
  /** @nullable */
  payout_item_id?: string | null;
  /** @nullable */
  payout_item_name?: string | null;
  /**
     * `null` = Unspecified.
     * @nullable
     */
  payout_type?: string | null;
  /** Who recorded it. */
  teller_id: string;
  teller_name: string;
  till_id: string;
}
