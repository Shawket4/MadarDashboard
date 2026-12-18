/* eslint-disable */
// @ts-nocheck

/**
 * The editor step a problem belongs to (the rail shows a dot there).
 */
export type Step = typeof Step[keyof typeof Step];


export const Step = {
  kind: 'kind',
  options: 'options',
  amount: 'amount',
  prices: 'prices',
  stock: 'stock',
  used_on: 'used_on',
} as const;
