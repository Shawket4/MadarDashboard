/* eslint-disable */
// @ts-nocheck

/**
 * Whose location the caller must work at to take an action. Also "who
 * started the transfer" (`StockTransfer::initiated_by`).
 */
export type Side = typeof Side[keyof typeof Side];


export const Side = {
  source: 'source',
  destination: 'destination',
} as const;
