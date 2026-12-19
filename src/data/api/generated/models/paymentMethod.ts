/* eslint-disable */
// @ts-nocheck

/**
 * How a supplier was paid. `till_cash` pays out of an open till and posts at once.
 */
export type PaymentMethod = typeof PaymentMethod[keyof typeof PaymentMethod];


export const PaymentMethod = {
  till_cash: 'till_cash',
  safe_cash: 'safe_cash',
  bank_transfer: 'bank_transfer',
  instapay: 'instapay',
  cheque: 'cheque',
  wallet: 'wallet',
} as const;
