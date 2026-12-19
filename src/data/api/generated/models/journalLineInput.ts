/* eslint-disable */
// @ts-nocheck

/**
 * One line of a manual entry: exactly one of `debit` / `credit` above 0.
 */
export interface JournalLineInput {
  /** The account. */
  account_id: string;
  /**
     * The location.
     * @nullable
     */
  branch_id?: string | null;
  /**
     * The credit amount.
     * @nullable
     */
  credit?: number | null;
  /**
     * The debit amount.
     * @nullable
     */
  debit?: number | null;
  /**
     * A line note.
     * @nullable
     */
  label?: string | null;
  /**
     * The supplier.
     * @nullable
     */
  supplier_id?: string | null;
}
