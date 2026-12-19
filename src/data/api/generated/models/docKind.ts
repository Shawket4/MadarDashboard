/* eslint-disable */
// @ts-nocheck

/**
 * What a supplier document is: a bill (we owe more), a debit note (we owe less: goods returned or a price correction) or an opening balance (either sign).
 */
export type DocKind = typeof DocKind[keyof typeof DocKind];


export const DocKind = {
  bill: 'bill',
  debit_note: 'debit_note',
  opening: 'opening',
} as const;
