/* eslint-disable */
// @ts-nocheck
import type { Account } from './account';
import type { GeneralLedgerLine } from './generalLedgerLine';

/**
 * `GET .../reports/general-ledger`.
 */
export interface GeneralLedger {
  /** The account. */
  account: Account;
  /** The balance after the last line. */
  closing_balance: number;
  /** First day. */
  from: string;
  /** The lines in date order. */
  lines: GeneralLedgerLine[];
  /** The balance before `from`. */
  opening_balance: number;
  /** Last day. */
  to: string;
  /** Σ credit of the lines. */
  total_credit: number;
  /** Σ debit of the lines. */
  total_debit: number;
}
