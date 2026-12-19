/* eslint-disable */
// @ts-nocheck

/**
 * How an order was sent to the supplier.
 */
export type SendChannel = typeof SendChannel[keyof typeof SendChannel];


export const SendChannel = {
  pdf: 'pdf',
  whatsapp: 'whatsapp',
  other: 'other',
} as const;
