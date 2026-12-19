/* eslint-disable */
// @ts-nocheck

/**
 * What a transfer is priced at between two locations.
 */
export type TransferPricing = typeof TransferPricing[keyof typeof TransferPricing];


export const TransferPricing = {
  cost: 'cost',
  cost_plus: 'cost_plus',
} as const;
