/* eslint-disable */
// @ts-nocheck

/**
 * A payment-term line takes a share of the total (basis points) or a fixed amount.
 */
export type TermLineKind = typeof TermLineKind[keyof typeof TermLineKind];


export const TermLineKind = {
  percent: 'percent',
  fixed: 'fixed',
} as const;
