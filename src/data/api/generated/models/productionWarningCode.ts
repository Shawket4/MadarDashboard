/* eslint-disable */
// @ts-nocheck

export type ProductionWarningCode = typeof ProductionWarningCode[keyof typeof ProductionWarningCode];


export const ProductionWarningCode = {
  INPUT_SHORT: 'INPUT_SHORT',
  BELOW_ZERO: 'BELOW_ZERO',
  COST_MISSING: 'COST_MISSING',
  OVERUSE: 'OVERUSE',
  UNDERUSE: 'UNDERUSE',
} as const;
