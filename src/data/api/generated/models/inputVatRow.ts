/* eslint-disable */
// @ts-nocheck

/**
 * Input VAT per month and branch (posted bills minus posted debit notes).
 */
export interface InputVatRow {
  bills: number;
  /** @nullable */
  branch_id?: string | null;
  /** @nullable */
  branch_name?: string | null;
  month: string;
  subtotal: number;
  total: number;
  vat: number;
}
