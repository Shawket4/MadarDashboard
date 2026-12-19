/* eslint-disable */
// @ts-nocheck

/**
 * What a statement or ledger line is.
 */
export type LedgerKind = typeof LedgerKind[keyof typeof LedgerKind];


export const LedgerKind = {
  bill: 'bill',
  debit_note: 'debit_note',
  opening: 'opening',
  payment: 'payment',
  payment_reversal: 'payment_reversal',
} as const;
