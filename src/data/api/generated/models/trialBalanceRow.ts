/* eslint-disable */
// @ts-nocheck
import type { AccountType } from './accountType';
import type { Subtype } from './subtype';

/**
 * One row of the trial balance.
 */
export interface TrialBalanceRow {
  /** The account. */
  account_id: string;
  /** Credit balance at `to`. */
  closing_credit: number;
  /** Debit balance at `to`. */
  closing_debit: number;
  /** Its code. */
  code: string;
  /** Its name in the caller's language. */
  name: string;
  /** Credit balance carried in at `from`. */
  opening_credit: number;
  /** Debit balance carried in at `from`. */
  opening_debit: number;
  /** Credits in the period. */
  period_credit: number;
  /** Debits in the period. */
  period_debit: number;
  /** Its subtype. */
  subtype: Subtype;
  /** Its type. */
  type: AccountType;
}
