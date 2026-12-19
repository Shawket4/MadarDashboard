/* eslint-disable */
// @ts-nocheck

export type ReportGeneralLedgerParams = {
  /** The account. */
  account_id: string;
  /** First day. */
  from: string;
  /** Last day. */
  to: string;
  /** Only this location. */
  branch_id?: string;
  /** Only this supplier. */
  supplier_id?: string;
};
