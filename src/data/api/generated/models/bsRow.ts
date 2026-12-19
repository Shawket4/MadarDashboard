/* eslint-disable */
// @ts-nocheck

/**
 * One row of the balance sheet.
 */
export interface BsRow {
  /**
     * The account (absent on the two earnings lines).
     * @nullable
     */
  account_id?: string | null;
  /** The amount, signed by the account's normal side. */
  amount: number;
  /**
     * Its code.
     * @nullable
     */
  code?: string | null;
  /** Its name. */
  name: string;
}
