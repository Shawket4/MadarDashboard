/* eslint-disable */
// @ts-nocheck

/**
 * Who bears a transit loss.
 */
export type ChargedTo = typeof ChargedTo[keyof typeof ChargedTo];


export const ChargedTo = {
  source: 'source',
  destination: 'destination',
  carrier: 'carrier',
} as const;
