/* eslint-disable */
// @ts-nocheck

/**
 * A supplier payment's lifecycle.
 */
export type PaymentStatus = typeof PaymentStatus[keyof typeof PaymentStatus];


export const PaymentStatus = {
  draft: 'draft',
  posted: 'posted',
  reversed: 'reversed',
  cancelled: 'cancelled',
} as const;
