/* eslint-disable */
// @ts-nocheck

/**
 * What a bill is matched against: what was received (net of returns) or what was ordered.
 */
export type BillControl = typeof BillControl[keyof typeof BillControl];


export const BillControl = {
  received: 'received',
  ordered: 'ordered',
} as const;
