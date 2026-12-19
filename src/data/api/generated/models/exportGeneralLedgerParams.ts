/* eslint-disable */
// @ts-nocheck

export type ExportGeneralLedgerParams = {
  /** First day. */
  from: string;
  /** Last day. */
  to: string;
  /** Only this location. */
  branch_id?: string;
  /** Only this account (general-ledger export). */
  account_id?: string;
};
