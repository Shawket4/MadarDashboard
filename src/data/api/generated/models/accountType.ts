/* eslint-disable */
// @ts-nocheck

/**
 * The five account types. The normal side follows the type (asset and
 * expense: debit; liability, equity and income: credit).
 */
export type AccountType = typeof AccountType[keyof typeof AccountType];


export const AccountType = {
  asset: 'asset',
  liability: 'liability',
  equity: 'equity',
  income: 'income',
  expense: 'expense',
} as const;
