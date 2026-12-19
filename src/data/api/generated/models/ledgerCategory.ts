/* eslint-disable */
// @ts-nocheck

/**
 * The ledger CSV's category column: `AP_BILL`, `AP_DEBIT_NOTE`, `AP_OPENING`, `AP_PAYMENT`, `AP_PAYMENT_REVERSAL`.
 */
export type LedgerCategory = typeof LedgerCategory[keyof typeof LedgerCategory];


export const LedgerCategory = {
  BILL: 'BILL',
  DEBIT_NOTE: 'DEBIT_NOTE',
  OPENING: 'OPENING',
  PAYMENT: 'PAYMENT',
  PAYMENT_REVERSAL: 'PAYMENT_REVERSAL',
} as const;
