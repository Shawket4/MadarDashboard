/* eslint-disable */
// @ts-nocheck

/**
 * Where an allocation's money comes from.
 */
export type AllocationSource = typeof AllocationSource[keyof typeof AllocationSource];


export const AllocationSource = {
  payment: 'payment',
  debit_note: 'debit_note',
  opening: 'opening',
} as const;
