/* eslint-disable */
// @ts-nocheck

/**
 * How much of a posted bill is settled, derived from its allocations and never stored.
 */
export type PayState = typeof PayState[keyof typeof PayState];


export const PayState = {
  not_paid: 'not_paid',
  partial: 'partial',
  paid: 'paid',
} as const;
