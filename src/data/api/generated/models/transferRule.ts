/* eslint-disable */
// @ts-nocheck

/**
 * How an organisation lets stock move between its locations.
 */
export type TransferRule = typeof TransferRule[keyof typeof TransferRule];


export const TransferRule = {
  open: 'open',
  request_accept: 'request_accept',
} as const;
