/* eslint-disable */
// @ts-nocheck

/**
 * What a price warning compares the bill price with.
 */
export type PriceAgainst = typeof PriceAgainst[keyof typeof PriceAgainst];


export const PriceAgainst = {
  order: 'order',
  receipt: 'receipt',
} as const;
