/* eslint-disable */
// @ts-nocheck

/**
 * How an option is recorded on the sale (`legacy_source`). Set when the
 * option is made and never changed: `addon` for every new option.
 */
export type SaleRecord = typeof SaleRecord[keyof typeof SaleRecord];


export const SaleRecord = {
  addon: 'addon',
  optional: 'optional',
} as const;
