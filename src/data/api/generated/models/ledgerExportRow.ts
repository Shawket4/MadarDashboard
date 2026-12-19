/* eslint-disable */
// @ts-nocheck

/**
 * One line of the general-ledger export.
 */
export interface LedgerExportRow {
  /** The account's code. */
  account_code: string;
  /** The account's name. */
  account_name: string;
  /** The running balance, signed by the account's normal side. */
  balance: number;
  /**
     * The location's name.
     * @nullable
     */
  branch_name?: string | null;
  /** The credit amount. */
  credit: number;
  /** The date. */
  date: string;
  /** The debit amount. */
  debit: number;
  /**
     * The entry's reference.
     * @nullable
     */
  entry_ref?: string | null;
  /**
     * The line note.
     * @nullable
     */
  label?: string | null;
  /**
     * The source's display reference.
     * @nullable
     */
  source_ref?: string | null;
  /**
     * The supplier's name.
     * @nullable
     */
  supplier_name?: string | null;
}
